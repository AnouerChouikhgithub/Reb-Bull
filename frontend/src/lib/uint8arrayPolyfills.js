// PDF.js 6 uses the ES2025 Uint8Array hex/base64 helpers. Chromium < 133,
// older Safari/Firefox and some embedded browsers do not ship them yet, so
// provide spec-shaped fallbacks before pdfjs is imported.
const define = (target, name, value) => {
  if (typeof target[name] !== 'function') {
    Object.defineProperty(target, name, {
      value,
      writable: true,
      configurable: true,
    });
  }
};

define(Uint8Array.prototype, 'toHex', function toHex() {
  return Array.from(this, (byte) => byte.toString(16).padStart(2, '0')).join('');
});

define(Uint8Array, 'fromHex', function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) {
    throw new SyntaxError('Invalid hex string');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
});

define(Uint8Array.prototype, 'toBase64', function toBase64() {
  let binary = '';
  for (const byte of this) binary += String.fromCharCode(byte);
  return btoa(binary);
});

define(Uint8Array, 'fromBase64', function fromBase64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
});

// PDF.js 6 uses the Map upsert proposal as a cache primitive. Older engines
// throw from this path even when the rest of the renderer is compatible.
define(Map.prototype, 'getOrInsert', function getOrInsert(key, value) {
  if (!this.has(key)) this.set(key, value);
  return this.get(key);
});

define(Map.prototype, 'getOrInsertComputed', function getOrInsertComputed(key, callback) {
  if (!this.has(key)) this.set(key, callback(key));
  return this.get(key);
});

define(WeakMap.prototype, 'getOrInsert', function getOrInsert(key, value) {
  if (!this.has(key)) this.set(key, value);
  return this.get(key);
});

define(WeakMap.prototype, 'getOrInsertComputed', function getOrInsertComputed(key, callback) {
  if (!this.has(key)) this.set(key, callback(key));
  return this.get(key);
});

define(Math, 'sumPrecise', function sumPrecise(values) {
  let sum = 0;
  let compensation = 0;
  for (const value of values) {
    const adjusted = value - compensation;
    const next = sum + adjusted;
    compensation = (next - sum) - adjusted;
    sum = next;
  }
  return sum;
});

export {};