#!/usr/bin/env node
// Memory budget check for a running build.
//
//   npm run measure:memory http://127.0.0.1:4173/fr/
//
// Launches the Chrome installed on this machine against a throw-away profile,
// browses the site at 1366x768 and at 390x844, and reports three numbers
// separately:
//
//   * JS heap            — the page's JavaScript heap (CDP, after a forced GC)
//   * page renderer      — private bytes of the renderer that holds the page
//   * all Chrome         — private bytes summed over every process of this run
//
// Only the page-renderer figure is compared with the 300 000 000 byte budget;
// the whole-browser total is a different measurement and is never compared
// with it. Exits 1 when the peak page-renderer figure is over budget.
//
// Node built-ins only: no dependencies, no DevTools package. Fresh profile per
// viewport, so nothing is inherited from a previous run or from a signed-in
// browser.

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BUDGET_BYTES = 300_000_000;
const URL_ARG = process.argv[2] || 'http://127.0.0.1:4173/fr/';
const PROBE_BYTES = 80 * 1024 * 1024;
const CYCLES = 20;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(message) {
  console.error(`measure:memory — ${message}`);
  process.exit(2);
}

function chromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  const found = candidates.find((candidate) => candidate && fs.existsSync(candidate));
  if (!found) fail('Chrome not found; set CHROME_PATH to the executable.');
  return found;
}

function chromeVersion(binary) {
  try {
    if (process.platform === 'win32') {
      // chrome.exe writes its version into the executable's file description.
      const out = execFileSync('powershell.exe', [
        '-NoProfile',
        '-Command',
        `(Get-Item '${binary.replace(/'/g, "''")}').VersionInfo.ProductVersion`,
      ], { encoding: 'utf8' });
      return out.trim();
    }
    return execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function machineDescription() {
  const cpu = os.cpus()?.[0]?.model?.trim() ?? 'unknown CPU';
  const ram = `${(os.totalmem() / 1024 ** 3).toFixed(1)} GB RAM`;
  return `${os.platform()} ${os.release()} ${os.arch()}, ${cpu}, ${ram}`;
}

function gitCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

/**
 * Every process of this run, with private bytes. On Windows the profile
 * directory is part of each child's command line, so a run on a shared machine
 * only ever counts its own processes.
 */
function sampleProcesses(profileDir) {
  if (process.platform !== 'win32') return null;
  const script = [
    "$dir = $env:MM_PROFILE",
    'Get-CimInstance Win32_Process -Filter "Name=\'chrome.exe\'" |',
    '  Where-Object { $_.CommandLine -like "*$dir*" } |',
    '  ForEach-Object {',
    '    $p = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue',
    '    if ($p) {',
    "      $type = 'browser'",
    "      if ($_.CommandLine -match '--type=([a-z-]+)') { $type = $Matches[1] }",
    '      [pscustomobject]@{ pid = $_.ProcessId; type = $type; private = $p.PrivateMemorySize64 }',
    '    }',
    '  } | ConvertTo-Json -Compress',
  ].join('\n');
  try {
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], {
      encoding: 'utf8',
      env: { ...process.env, MM_PROFILE: profileDir },
    }).trim();
    if (!out) return [];
    const parsed = JSON.parse(out);
    return (Array.isArray(parsed) ? parsed : [parsed]).map((row) => ({
      pid: Number(row.pid),
      type: String(row.type),
      private: Number(row.private),
    }));
  } catch {
    return null;
  }
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(`${message.error.message}`));
        else resolve(message.result);
        return;
      }
      if (message.method) this.events.push(message);
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method} timed out`));
      }, 30_000);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || 'page threw');
    }
    return result.result?.value;
  }

  async waitForEvent(method, timeout = 20_000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const hit = this.events.find((event) => event.method === method);
      if (hit) {
        this.events = this.events.filter((event) => event !== hit);
        return hit;
      }
      await sleep(50);
    }
    return null;
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} → ${response.status}`);
  return response.json();
}

async function launchChrome(binary, profileDir) {
  const port = 9500 + Math.floor(Math.random() * 300);
  const args = [
    `--user-data-dir=${profileDir}`,
    '--remote-debugging-port=' + port,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--window-size=1366,768',
    '--window-position=-32000,-32000',
    'about:blank',
  ];
  const child = spawn(binary, args, { stdio: 'ignore', detached: false });
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const version = await fetchJson(`http://127.0.0.1:${port}/json/version`);
      return { child, port, version };
    } catch {
      await sleep(200);
    }
  }
  throw new Error('Chrome did not expose a debugging port in 30 s');
}

async function openPage(port) {
  const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((target) => target.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  return new CDP(ws);
}

async function sample(client, profileDir) {
  await client.send('HeapProfiler.collectGarbage');
  await client.send('Performance.enable');
  const metrics = await client.send('Performance.getMetrics');
  const heap = metrics.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null;
  const processes = sampleProcesses(profileDir);
  const total = processes
    ? processes.reduce((sum, process_) => sum + process_.private, 0)
    : null;
  const renderers = processes
    ? processes.filter((process_) => process_.type === 'renderer')
    : [];
  return { heap, total, renderers, processes };
}

/** The renderer holding the page: the one whose private bytes jump when the page allocates. */
async function findPageRenderer(client, profileDir) {
  if (process.platform !== 'win32') return null;
  const before = sampleProcesses(profileDir) ?? [];
  await client.evaluate(
    `(() => { window.__mmProbe = new Uint8Array(${PROBE_BYTES}); window.__mmProbe[0] = 1; return window.__mmProbe.length; })()`,
  );
  await sleep(600);
  const after = sampleProcesses(profileDir) ?? [];
  const growth = new Map();
  for (const process_ of after) {
    if (process_.type !== 'renderer') continue;
    const previous = before.find((row) => row.pid === process_.pid);
    growth.set(process_.pid, process_.private - (previous?.private ?? 0));
  }
  const best = [...growth.entries()].sort((a, b) => b[1] - a[1])[0];
  await client.evaluate('(() => { window.__mmProbe = null; return true; })()');
  return best && best[1] > PROBE_BYTES / 2 ? best[0] : null;
}

/** Clicks the first element that matches any selector (and is visible). */
async function click(client, selectors) {
  return client.evaluate(
    `(() => {
      const selectors = ${JSON.stringify(selectors)};
      for (const selector of selectors) {
        const nodes = [...document.querySelectorAll(selector)];
        const node = nodes.find((candidate) => candidate.offsetParent !== null || candidate.getClientRects().length);
        if (node) { node.click(); return selector; }
      }
      return null;
    })()`,
  );
}

async function pressEscape(client) {
  await client.send('Input.dispatchKeyEvent', {
    type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27,
  });
  await client.send('Input.dispatchKeyEvent', {
    type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27,
  });
}

async function navigate(client, url) {
  await client.send('Page.navigate', { url });
  await client.waitForEvent('Page.loadEventFired', 25_000);
  await sleep(600);
}

const GALLERY_NEXT = ['.gallery__arrow--next', 'button[aria-label*="ext"]'];
const VIDEO_OPEN = [
  '.card--video .card__hit',
  '.card--video button',
  'button[aria-haspopup="dialog"]',
];
const VIDEO_CLOSE = ['.dialog__close', '.video-modal__close', 'button[aria-label*="lose"]'];
const SEARCH_OPEN = ['.site-control--search', 'button[aria-label*="earch"]', 'button[aria-label*="echerche"]'];
const SEARCH_INPUT = ['.search-overlay__input', 'input[type="search"]'];
const THEME = ['.site-control--theme'];
const LANGUAGE = ['.site-lang__select', 'select.site-lang__select'];

async function typeInto(client, selectors, text) {
  const focused = await client.evaluate(
    `(() => {
      const selectors = ${JSON.stringify(selectors)};
      for (const selector of selectors) {
        const node = document.querySelector(selector);
        if (node) { node.focus(); return selector; }
      }
      return null;
    })()`,
  );
  if (!focused) return null;
  await client.send('Input.insertText', { text });
  return focused;
}

async function switchLanguage(client) {
  return client.evaluate(
    `(() => {
      const selectors = ${JSON.stringify(LANGUAGE)};
      for (const selector of selectors) {
        const select = document.querySelector(selector);
        if (!select) continue;
        select.value = select.value === 'ar' ? 'en' : select.value === 'en' ? 'fr' : 'en';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return select.value;
      }
      return null;
    })()`,
  );
}

async function browse(client, base, { watch }) {
  const moments = [];
  const record = async (name, client_, profileDir, pageRenderer) => {
    const value = await sample(client_, profileDir);
    const rendererPrivate = pageRenderer
      ? value.renderers.find((row) => row.pid === pageRenderer)?.private ?? null
      : null;
    const entry = {
      moment: name,
      heap: value.heap,
      rendererPrivate,
      chromeTotal: value.total,
    };
    moments.push(entry);
    if (watch) watch(entry);
    return entry;
  };

  await navigate(client, base);
  await sleep(3000);
  const pageRenderer = await findPageRenderer(client, client.profileDir);
  await record('home idle', client, client.profileDir, pageRenderer);

  await client.evaluate('window.scrollTo(0, document.body.scrollHeight)');
  await sleep(1200);
  await record('home scrolled', client, client.profileDir, pageRenderer);

  for (let index = 0; index < 5; index += 1) {
    await click(client, GALLERY_NEXT);
    await sleep(500);
  }
  await record('gallery slides', client, client.profileDir, pageRenderer);

  // The video rail mounts lazily when it nears the viewport, so bring it in
  // before looking for its play button.
  await client.evaluate(
    "(() => { const rail = document.querySelector('#home-videos'); if (rail) rail.scrollIntoView({ block: 'center' }); return !!rail; })()",
  );
  await sleep(1500);
  const opened = await click(client, VIDEO_OPEN);
  await sleep(1500);
  await client.evaluate(
    "(() => { const v = document.querySelector('video'); if (v) { v.muted = true; v.play().catch(() => {}); } return !!v; })()",
  );
  await sleep(1500);
  await pressEscape(client);
  await sleep(300);
  // A dialog that ignores Escape still has to close before the next moment.
  if (await client.evaluate('!!document.querySelector(".video-modal")')) {
    await click(client, VIDEO_CLOSE);
  }
  await sleep(500);
  await record(`video open/close${opened ? '' : ' (trigger not found)'}`, client, client.profileDir, pageRenderer);

  const searchOpened = await click(client, SEARCH_OPEN);
  await sleep(600);
  await typeInto(client, SEARCH_INPUT, 'aer');
  await sleep(800);
  await pressEscape(client);
  await sleep(500);
  await record(`search${searchOpened ? '' : ' (trigger not found)'}`, client, client.profileDir, pageRenderer);

  const storyHref = await client.evaluate(
    '(() => { const a = document.querySelector(\'a[href*="/story/"]\'); return a ? a.getAttribute("href") : null; })()',
  );
  const athleteHref = await client.evaluate(
    '(() => { const a = document.querySelector(\'a[href*="/athlete/"]\'); return a ? a.getAttribute("href") : null; })()',
  );
  if (storyHref) {
    await navigate(client, new URL(storyHref, base).href);
    await record('story page', client, client.profileDir, pageRenderer);
  }
  if (athleteHref) {
    await navigate(client, new URL(athleteHref, base).href);
    await record('athlete page', client, client.profileDir, pageRenderer);
  }

  // Event pages are linked from the home page and from the hub; the athlete
  // page has neither, so go back home first and fall back to the hub.
  await navigate(client, base);
  let eventHref = await client.evaluate(
    '(() => { const a = document.querySelector(\'a[href*="/events/"]\'); return a ? a.getAttribute("href") : null; })()',
  );
  if (!eventHref) {
    await navigate(client, new URL('events', base).href);
    eventHref = await client.evaluate(
      '(() => { const a = document.querySelector(\'a[href*="/events/"]\'); return a ? a.getAttribute("href") : null; })()',
    );
  }
  if (eventHref) {
    await navigate(client, new URL(eventHref, base).href);
    const tabs = await client.evaluate(
      '(() => [...document.querySelectorAll(\'[role="tab"]\')].map((tab) => tab.id || tab.textContent.trim()))()',
    );
    for (let index = 0; index < (tabs?.length ?? 0); index += 1) {
      await client.evaluate(
        `(() => { const tabs = [...document.querySelectorAll('[role="tab"]')]; tabs[${index}]?.click(); return true; })()`,
      );
      await sleep(500);
    }
    await record(`event page, ${tabs?.length ?? 0} tabs`, client, client.profileDir, pageRenderer);
  }

  await navigate(client, base);
  await switchLanguage(client);
  await sleep(800);
  await click(client, THEME);
  await sleep(400);
  await click(client, THEME);
  await sleep(800);
  await record('language + theme', client, client.profileDir, pageRenderer);

  // 20 repeat cycles of the same browsing, in one tab, as a retention check.
  for (let cycle = 1; cycle <= CYCLES; cycle += 1) {
    await client.evaluate('window.scrollTo(0, document.body.scrollHeight)');
    await sleep(250);
    await click(client, GALLERY_NEXT);
    await sleep(200);
    await click(client, VIDEO_OPEN);
    await sleep(300);
    await pressEscape(client);
    await click(client, SEARCH_OPEN);
    await sleep(200);
    await pressEscape(client);
    await switchLanguage(client);
    await sleep(200);
    await click(client, THEME);
    if (storyHref) await navigate(client, new URL(storyHref, base).href);
    await navigate(client, base);
    await record(`cycle ${cycle}`, client, client.profileDir, pageRenderer);
  }

  return { moments, pageRenderer };
}

function mib(bytes) {
  return bytes == null ? 'n/a' : `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
}

async function main() {
  const binary = chromePath();
  const commit = gitCommit();
  const machine = machineDescription();
  const version = chromeVersion(binary);

  console.log('memory budget check');
  console.log(`  url      ${URL_ARG}`);
  console.log(`  commit   ${commit}`);
  console.log(`  machine  ${machine}`);
  console.log(`  chrome   ${version} (${binary})`);
  console.log(`  budget   ${BUDGET_BYTES} bytes page-renderer private`);
  if (process.platform !== 'win32') {
    fail('private-memory sampling is implemented for Windows only (Get-Process).');
  }

  const report = {
    url: URL_ARG,
    commit,
    machine,
    chrome: version,
    budgetBytes: BUDGET_BYTES,
    viewports: {},
  };

  for (const viewport of [
    { name: 'desktop', width: 1366, height: 768 },
    { name: 'mobile', width: 390, height: 844 },
  ].filter((entry) => !process.env.MM_VIEWPORT || process.env.MM_VIEWPORT === entry.name)) {
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-profile-'));
    const { child, port } = await launchChrome(binary, profileDir);
    let client;
    try {
      client = await openPage(port);
      client.profileDir = profileDir;
      await client.send('Page.enable');
      await client.send('Runtime.enable');
      await client.send('Performance.enable');
      await client.send('HeapProfiler.enable');
      await client.send('Emulation.setDeviceMetricsOverride', {
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: 1,
        mobile: viewport.name === 'mobile',
      });
      const { moments, pageRenderer } = await browse(client, URL_ARG, {
        watch: (entry) => {
          process.stdout.write(
            `  ${viewport.name} · ${entry.moment}: heap ${mib(entry.heap)}, renderer ${mib(entry.rendererPrivate)}\n`,
          );
        },
      });
      const cycleKeys = moments.filter((entry) => entry.moment.startsWith('cycle '));
      const peaks = (list) => ({
        heap: Math.max(...list.map((entry) => entry.heap ?? 0)),
        rendererPrivate: Math.max(...list.map((entry) => entry.rendererPrivate ?? 0)),
        chromeTotal: Math.max(...list.map((entry) => entry.chromeTotal ?? 0)),
      });
      report.viewports[viewport.name] = {
        size: `${viewport.width}x${viewport.height}`,
        pageRendererPid: pageRenderer,
        moments,
        peakAllMoments: peaks(moments),
        firstCycle: cycleKeys[0] ?? null,
        lastCycle: cycleKeys[cycleKeys.length - 1] ?? null,
        peakCycles: cycleKeys.length ? peaks(cycleKeys) : null,
      };
    } finally {
      try {
        client?.ws?.close();
      } catch {
        // the socket is already gone
      }
      child.kill();
      await sleep(2500);
      try {
        fs.rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // Chrome may still hold a file in the throw-away profile; it lives in
        // the temp directory, so leaving it behind cannot affect the report.
      }
    }
  }

  console.log('\nviewpoint            JS heap peak   page renderer peak   all Chrome peak');
  for (const [name, data] of Object.entries(report.viewports)) {
    const peak = data.peakAllMoments;
    console.log(
      `${name.padEnd(20)} ${mib(peak.heap).padStart(13)} ${mib(peak.rendererPrivate).padStart(21)} ${mib(peak.chromeTotal).padStart(17)}`,
    );
  }

  const worst = Math.max(
    ...Object.values(report.viewports).map((data) => data.peakAllMoments.rendererPrivate ?? 0),
  );
  report.peakRendererPrivate = worst;
  console.log(`\npeak page renderer private: ${worst} bytes (${mib(worst)})`);
  console.log(JSON.stringify(report, null, 2));

  if (worst > BUDGET_BYTES) {
    console.error(`\nFAIL: ${worst} bytes exceeds the ${BUDGET_BYTES} byte budget`);
    process.exit(1);
  }
  console.log(`\nOK: under the ${BUDGET_BYTES} byte budget`);
}

main().catch((error) => fail(error.stack || String(error)));
