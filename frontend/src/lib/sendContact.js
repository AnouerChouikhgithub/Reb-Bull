/**
 * Error thrown by sendContact. `code` is a stable identifier the form maps to
 * a translated message instead of showing raw server text.
 */
export class ContactError extends Error {
  constructor(code, { status = null, cause } = {}) {
    super(code, { cause });
    this.name = 'ContactError';
    this.code = code;
    this.status = status;
  }
}

const REQUEST_TIMEOUT_MS = 15_000;

export async function sendContact(payload) {
  let res;

  try {
    res = await fetch('/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (cause) {
    // Network failure or timeout: the request never got a usable answer.
    throw new ContactError('offline', { cause });
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ContactError(res.status === 429 ? 'rate-limited' : 'failed', {
      status: res.status,
      cause: data?.error,
    });
  }

  return res.json().catch(() => ({}));
}

export default sendContact;
