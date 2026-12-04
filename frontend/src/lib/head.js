// Removes the template's per-route head tags before the prerender inserts the
// page's own set.
//
// The tags in index.html are written across several lines, so a pattern that
// expects `<meta name="…"` on one line misses them and the page ends up with
// two descriptions. Everything here works on whole tags, tolerating any
// attribute order, spacing, quoting and line breaks.

const DYNAMIC_META_KEY = /^(?:description|og:[^"']+|twitter:[^"']+)$/i;
const DYNAMIC_REL = /^(?:canonical|alternate)$/i;

function attribute(tag, name) {
  const pattern = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>=]+))`, 'i');
  const match = pattern.exec(tag);
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? '';
}

function isDynamicMeta(tag) {
  const key = attribute(tag, 'property') ?? attribute(tag, 'name');
  return key !== null && DYNAMIC_META_KEY.test(key.trim());
}

function isDynamicLink(tag) {
  const rel = attribute(tag, 'rel');
  return rel !== null && DYNAMIC_REL.test(rel.trim());
}

/** Strips title, description, Open Graph, Twitter, canonical and hreflang. */
export function stripDynamicHead(html) {
  return String(html)
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\b[^>]*>/gi, (tag) => (isDynamicMeta(tag) ? '' : tag))
    .replace(/<link\b[^>]*>/gi, (tag) => (isDynamicLink(tag) ? '' : tag));
}
