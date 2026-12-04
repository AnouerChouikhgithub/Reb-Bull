import {
  VALIDATION,
  isContactCategory,
} from "../src/constants/formValidation.js";

const JSON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isString = (value) => typeof value === "string";

const getHeaderOrigin = (req) => {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  try {
    return new URL(origin).origin;
  } catch {
    return "invalid";
  }
};

/**
 * The hosting edge sets x-forwarded-host/proto and terminates TLS. The request
 * URL origin is trusted; ALLOWED_ORIGINS adds an explicit custom origin
 * (comma-separated) when a proxy changes those headers.
 */
function isAllowedOrigin(req, requestOrigin) {
  if (!requestOrigin || requestOrigin === "invalid") return false;

  const requestUrl = new URL(req.url);
  const allowed = new Set([requestUrl.origin]);

  // Use deployment configuration, not request-supplied forwarding headers, to
  // establish trusted public origins. Forwarding headers can be spoofed by a
  // direct caller if the edge does not overwrite them.
  for (const value of [process.env.URL, process.env.DEPLOY_PRIME_URL]) {
    if (!value) continue;
    try {
      const origin = new URL(value);
      if (origin.protocol === "http:" || origin.protocol === "https:") {
        allowed.add(origin.origin);
      }
    } catch {
      // Ignore malformed platform configuration rather than trusting it.
    }
  }

  const configured = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  for (const value of configured) {
    try {
      const origin = new URL(value);
      if (origin.protocol === "http:" || origin.protocol === "https:") {
        allowed.add(origin.origin);
      }
    } catch {
      // Ignore malformed optional entries.
    }
  }

  return allowed.has(requestOrigin);
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitBuckets = new Map();

function getClientIp(req) {
  return req.headers.get("x-nf-client-connection-ip")
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}

function pruneRateLimitBuckets(now) {
  if (rateLimitBuckets.size < 500) return;
  for (const [key, bucket] of rateLimitBuckets) {
    if (now - bucket.startedAt >= RATE_LIMIT_WINDOW_MS) {
      rateLimitBuckets.delete(key);
    }
  }
}

/**
 * Best-effort, per-instance protection. Serverless instances can be recycled
 * and scaled, so this is a spam deterrent rather than a global quota. EmailJS
 * quota limits remain the hard backstop.
 */
function isRateLimited(req) {
  const now = Date.now();
  const key = getClientIp(req);
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || now - bucket.startedAt >= RATE_LIMIT_WINDOW_MS) {
    rateLimitBuckets.set(key, { startedAt: now, count: 1 });
    pruneRateLimitBuckets(now);
    return false;
  }

  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_REQUESTS;
}

async function readJsonBody(req) {
  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > VALIDATION.maxRequestBodyBytes) {
    return { error: "Payload too large", status: 413 };
  }

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > VALIDATION.maxRequestBodyBytes) {
    return { error: "Payload too large", status: 413 };
  }

  try {
    return { body: JSON.parse(raw) };
  } catch {
    return { error: "Invalid JSON", status: 400 };
  }
}

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, { Allow: "POST" });
  }

  const requestOrigin = getHeaderOrigin(req);
  if (!isAllowedOrigin(req, requestOrigin)) {
    return json({ error: "Forbidden" }, 403);
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return json({ error: "Unsupported content type" }, 415);
  }

  if (isRateLimited(req)) {
    return json(
      { error: "Too many requests" },
      429,
      { "Retry-After": String(Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)) },
    );
  }

  const parsed = await readJsonBody(req);
  if (parsed.error) return json({ error: parsed.error }, parsed.status);

  const body = parsed.body;
  if (!isPlainObject(body)) return json({ error: "Invalid JSON" }, 400);

  const { from_name, from_email, category, subject, message, website } = body;

  // Honeypot: bots fill this, humans never see it.
  if (website) return json({ ok: true });

  if (
    !isString(from_name)
    || !isString(from_email)
    || !isString(category)
    || !isString(subject)
    || !isString(message)
  ) {
    return json({ error: "Invalid fields" }, 400);
  }

  const name = from_name.trim();
  const email = from_email.trim();
  const topic = category.trim();
  const subjectLine = subject.trim();
  const msg = message.trim();

  if (
    !name
    || name.length > VALIDATION.maxNameLength
    || !VALIDATION.namePattern.test(name)
    || !email
    || email.length > VALIDATION.maxEmailLength
    || !VALIDATION.emailPattern.test(email)
    || !isContactCategory(topic)
    || !subjectLine
    || subjectLine.length < VALIDATION.minSubjectLength
    || subjectLine.length > VALIDATION.maxSubjectLength
    || !msg
    || msg.length > VALIDATION.maxMessageLength
  ) {
    return json({ error: "Invalid fields" }, 400);
  }

  const {
    EMAILJS_SERVICE_ID,
    EMAILJS_TEMPLATE_ID,
    EMAILJS_PUBLIC_KEY,
    EMAILJS_PRIVATE_KEY,
  } = process.env;

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    // Names only: never log values.
    console.error("Contact function is missing required EmailJS environment variables");
    return json({ error: "Server misconfigured" }, 500);
  }

  try {
    const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: {
          from_name: name,
          from_email: email,
          category: topic,
          subject: subjectLine,
          message: msg,
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      // Do not log the provider body: it can contain submission metadata.
      console.error("EmailJS request rejected", { status: res.status });
      return json({ error: "Email provider error" }, 502);
    }

    return json({ ok: true });
  } catch (err) {
    console.error("EmailJS request failed", { name: err?.name ?? "Error" });
    return json({ error: "Email provider error" }, 502);
  }
};

export const config = { path: "/api/contact" };
