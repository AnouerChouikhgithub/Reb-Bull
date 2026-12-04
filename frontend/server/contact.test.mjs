// @vitest-environment node
import { describe, expect, it } from 'vitest';
import handler from './contact.mjs';

const url = 'https://site.test/api/contact';
let ipCounter = 0;

function request(body, { method = 'POST', headers = {}, ip = `203.0.113.${++ipCounter}` } = {}) {
  return new Request(url, {
    method,
    headers: {
      'content-type': 'application/json',
      origin: 'https://site.test',
      'x-real-ip': ip,
      'x-nf-client-connection-ip': ip,
      ...headers,
    },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
}

const validBody = {
  from_name: 'Alex Martin',
  from_email: 'alex@example.com',
  category: 'field-notes',
  subject: 'A question about the project',
  message: 'Hello from the test suite.',
};

describe('contact function', () => {
  it('rejects unsupported methods and content types', async () => {
    expect((await handler(request(null, { method: 'GET' }))).status).toBe(405);

    const response = await handler(request(validBody, {
      headers: { 'content-type': 'text/plain' },
    }));
    expect(response.status).toBe(415);
  });

  it('rejects cross-origin callers', async () => {
    const response = await handler(request(validBody, {
      headers: { origin: 'https://evil.example' },
    }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
  });

  it('rejects requests without Origin and does not trust forwarded-host headers', async () => {
    const missingOrigin = new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...validBody, website: 'bot' }),
    });
    expect((await handler(missingOrigin)).status).toBe(403);

    const spoofedForwardedHost = request({ ...validBody, website: 'bot' }, {
      headers: {
        origin: 'https://attacker.example',
        'x-forwarded-host': 'attacker.example',
        'x-forwarded-proto': 'https',
      },
    });
    expect((await handler(spoofedForwardedHost)).status).toBe(403);
  });

  it('rejects malformed JSON and non-object bodies', async () => {
    const malformed = new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://site.test' },
      body: '{',
    });
    expect((await handler(malformed)).status).toBe(400);

    expect((await handler(request([validBody]))).status).toBe(400);
  });

  it('accepts a filled honeypot without contacting EmailJS', async () => {
    const response = await handler(request({ ...validBody, website: 'spam.example' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it('rejects invalid names, topics, subjects and oversized messages', async () => {
    for (const body of [
      { ...validBody, from_name: 'Alex123' },
      { ...validBody, from_name: 'a'.repeat(201) },
      { ...validBody, from_email: 'invalid' },
      { ...validBody, category: 'unknown-topic' },
      { ...validBody, category: '' },
      { ...validBody, subject: '' },
      { ...validBody, subject: 'ab' },
      { ...validBody, subject: 'x'.repeat(121) },
      { ...validBody, message: 'x'.repeat(5001) },
    ]) {
      const response = await handler(request(body));
      expect(response.status, JSON.stringify(body).slice(0, 80)).toBe(400);
    }
  });

  it('enforces the request-body ceiling', async () => {
    const response = await handler(request({
      ...validBody,
      message: 'x'.repeat(17 * 1024),
    }));
    expect(response.status).toBe(413);
  });

  it('rate limits per client and returns a retry hint', async () => {
    const ip = '198.51.100.99';
    for (let i = 0; i < 5; i += 1) {
      const response = await handler(request({ ...validBody, website: 'bot' }, { ip }));
      expect(response.status).toBe(200);
    }

    const limited = await handler(request({ ...validBody, website: 'bot' }, { ip }));
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('600');
    expect(await limited.json()).toEqual({ error: 'Too many requests' });
  });

  it('cannot be bypassed by rotating x-nf-client-connection-ip', async () => {
    const realIp = '198.51.100.201';
    for (let i = 0; i < 5; i += 1) {
      const response = await handler(request({ ...validBody, website: 'bot' }, {
        headers: {
          'x-real-ip': realIp,
          'x-nf-client-connection-ip': `10.0.0.${i}`,
        },
      }));
      expect(response.status).toBe(200);
    }

    const limited = await handler(request({ ...validBody, website: 'bot' }, {
      headers: {
        'x-real-ip': realIp,
        'x-nf-client-connection-ip': '10.0.0.250',
      },
    }));
    expect(limited.status).toBe(429);
  });

  it('keeps the bucket map bounded when no entry has expired', async () => {
    const firstIp = '198.51.100.250';
    for (let i = 0; i < 5; i += 1) {
      const response = await handler(request({ ...validBody, website: 'bot' }, { ip: firstIp }));
      expect(response.status).toBe(200);
    }

    // More distinct clients than the cap, all inside the window: a map that
    // only drops expired entries would keep the first client forever.
    for (let i = 0; i < 600; i += 1) {
      await handler(request({ ...validBody, website: 'bot' }, {
        ip: `10.${i >> 8}.${i % 256}.7`,
      }));
    }

    const afterFlood = await handler(request({ ...validBody, website: 'bot' }, { ip: firstIp }));
    expect(afterFlood.status).toBe(200);
  });

  it('returns JSON with no-store caching on errors', async () => {
    const response = await handler(request(null, { method: 'GET' }));
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
