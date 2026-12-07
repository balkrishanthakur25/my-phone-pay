const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const net = require("net");
const { URL } = require("url");

// Load .env from project root without overwriting explicit process.env overrides.
try {
  const envPath = path.join(__dirname, ".env");
  if (process.env.NODE_ENV !== "test" && fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  }
} catch { /* Ignore missing or unreadable .env */ }

const HOST = process.env.NODE_ENV === "production" ? "0.0.0.0" : (process.env.HOST || "127.0.0.1");
const PORT = Number(process.env.PORT || 4173);
const PAYMENT_MODE = (process.env.PAYMENT_MODE || "mock").toLowerCase();
const VPA_VERIFICATION_PROVIDER = (process.env.VPA_VERIFICATION_PROVIDER || "none").trim().toLowerCase() || "none";
const VPA_PATTERN = /^[a-z0-9._-]{2,}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i;
const PAYMENT_DEMO_OUTCOME = (process.env.PAYMENT_DEMO_OUTCOME || "success").toLowerCase();
if (!["success", "failed", "pending", "cancelled"].includes(PAYMENT_DEMO_OUTCOME)) {
  throw new Error("PAYMENT_DEMO_OUTCOME must be success, failed, pending, or cancelled.");
}
const STATIC_ROOT = path.join(__dirname, "dist");
const TLS_CERT = process.env.TLS_CERT;
const TLS_KEY = process.env.TLS_KEY;
const FORCE_HTTPS = process.env.FORCE_HTTPS === "true";
const PUBLIC_ORIGIN_VALUE = process.env.PUBLIC_ORIGIN || "";
if (Boolean(TLS_CERT) !== Boolean(TLS_KEY)) {
  throw new Error("Set both TLS_CERT and TLS_KEY to enable HTTPS.");
}
let PUBLIC_ORIGIN = "";
if (PUBLIC_ORIGIN_VALUE) {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(PUBLIC_ORIGIN_VALUE);
  } catch {
    throw new Error("PUBLIC_ORIGIN must be a valid HTTPS origin, for example https://pay.example.com.");
  }
  if (parsedOrigin.protocol !== "https:" || parsedOrigin.origin !== PUBLIC_ORIGIN_VALUE.replace(/\/$/, "")) {
    throw new Error("PUBLIC_ORIGIN must contain only an HTTPS scheme and hostname, without a path.");
  }
  PUBLIC_ORIGIN = parsedOrigin.origin;
}
if (FORCE_HTTPS && !PUBLIC_ORIGIN) {
  throw new Error("Set PUBLIC_ORIGIN to your canonical HTTPS domain when FORCE_HTTPS=true.");
}
const TLS_OPTIONS = TLS_CERT && TLS_KEY
  ? { cert: fs.readFileSync(TLS_CERT), key: fs.readFileSync(TLS_KEY) }
  : null;
const ENABLE_HSTS = process.env.ENABLE_HSTS === "true";
const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:"
};

function withSecurityHeaders(extra = {}, isSecureRequest = false) {
  return {
    ...SECURITY_HEADERS,
    ...(ENABLE_HSTS && isSecureRequest ? { "Strict-Transport-Security": "max-age=31536000" } : {}),
    ...extra
  };
}

function requestIsHttps(req) {
  if (TLS_OPTIONS) return true;
  // Only enable proxy-header based HTTPS enforcement behind a trusted proxy.
  return String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase() === "https";
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".ico": "image/x-icon"
};
const idempotentPreviews = new Map();
const previewRateLimits = new Map();
const vpaVerifyRateLimits = new Map();

function json(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, withSecurityHeaders({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    ...extraHeaders
  }, Boolean(res.secureTransport)));
  res.end(body);
}

function allowRateLimit(req, res, store, maxPerMinute, limitMessage) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",").map((part) => part.trim());
  const forwardedClient = forwarded.at(-1);
  const clientIp = forwardedClient && net.isIP(forwardedClient) ? forwardedClient : (req.socket.remoteAddress || "unknown");
  const now = Date.now();
  const recent = (store.get(clientIp) || []).filter((timestamp) => now - timestamp < 60_000);
  if (recent.length >= maxPerMinute) {
    json(res, 429, { message: limitMessage }, { "Retry-After": "60" });
    store.set(clientIp, recent);
    return false;
  }
  recent.push(now);
  store.set(clientIp, recent);
  if (store.size > 10_000) {
    for (const [key, timestamps] of store) {
      if (!timestamps.length || now - timestamps[timestamps.length - 1] >= 60_000) store.delete(key);
      if (store.size <= 8_000) break;
    }
  }
  return true;
}

function allowPreviewRequest(req, res) {
  return allowRateLimit(req, res, previewRateLimits, 30, "Too many demo preview requests. Try again in a minute.");
}

function allowVpaVerifyRequest(req, res) {
  return allowRateLimit(req, res, vpaVerifyRateLimits, 20, "Too many VPA verification requests. Try again in a minute.");
}

function readBody(req, max = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > max) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_error) {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function sanitizePath(urlPath) {
  const safePath = path
    .normalize(urlPath)
    .replace(/^(\.\.[/\\])+/, "")
    .replace(/^[/\\]+/, "");
  return safePath || "index.html";
}

function serveFile(req, res, pathname) {
  let filePath = pathname === "/" ? "index.html" : sanitizePath(pathname);
  filePath = path.join(STATIC_ROOT, filePath);

  if (!filePath.startsWith(STATIC_ROOT)) {
    json(res, 403, { message: "Forbidden" });
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      const fallback = path.join(STATIC_ROOT, "index.html");
      fs.readFile(fallback, (err, data) => {
        if (err) {
          json(res, 404, { message: "Not found" });
          return;
        }
        res.writeHead(200, withSecurityHeaders({
          "Content-Type": MIME[".html"],
          "Content-Length": data.length
        }, Boolean(res.secureTransport)));
        res.end(data);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";
    fs.readFile(filePath, (err, data) => {
      if (err) {
        json(res, 500, { message: "File read failed" });
        return;
      }
      const headers = withSecurityHeaders({
        "Content-Type": type,
        "Content-Length": data.length
      }, Boolean(res.secureTransport));
      if (ext === ".html") {
        headers["Cache-Control"] = "no-cache";
      } else {
        headers["Cache-Control"] = "public, max-age=300";
      }
      res.writeHead(200, headers);
      res.end(data);
    });
  });
}

function handlePay(body, res, idempotencyKey) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    json(res, 400, { message: "Invalid request body" });
    return;
  }
  if (Object.prototype.hasOwnProperty.call(body, "pin")) {
    json(res, 400, { message: "PIN data is not accepted by this demo" });
    return;
  }
  if (!/^[a-z0-9._:-]{8,128}$/i.test(idempotencyKey || "")) {
    json(res, 400, { message: "A valid idempotency key is required for this demo preview" });
    return;
  }
  const amount = Number(body.amount);
  const party = String(body.party || "").trim();
  const detail = typeof body.detail === "string" ? body.detail.trim().slice(0, 160) : "";
  const source = ["qr", "mobile", "manual"].includes(body.source) ? body.source : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 120) : "";

  if ((!party && !detail) || party.length > 120) {
    json(res, 400, { message: "Recipient details are missing or too long" });
    return;
  }
  if ((source === "qr" || source === "manual") && !/^[a-z0-9._-]{2,}@[a-z0-9.-]{2,}$/i.test(detail)) {
    json(res, 400, { message: "A valid UPI ID is required for this demo preview" });
    return;
  }
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 10_000_000 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6
  ) {
    json(res, 400, { message: "Invalid amount" });
    return;
  }
  if (PAYMENT_MODE !== "mock") {
    json(res, 503, {
      message: "No authorized payment provider is configured. No payment was attempted.",
      mode: PAYMENT_MODE
    });
    return;
  }

  const nowMs = Date.now();
  for (const [key, cached] of idempotentPreviews) {
    if (nowMs - cached.createdAt > 15 * 60 * 1000) idempotentPreviews.delete(key);
  }
  const requestHash = crypto.createHash("sha256").update(JSON.stringify({ party, detail, source, amount, message })).digest("hex");
  const previous = idempotentPreviews.get(idempotencyKey);
  if (previous) {
    if (previous.requestHash !== requestHash) {
      json(res, 409, { message: "This preview key was already used with different payment details" });
      return;
    }
    json(res, 200, previous.response);
    return;
  }

  const recordedAt = new Date().toISOString();
  const payment = {
    previewId: crypto.randomUUID(),
    demoTransactionId: `DEMO-${crypto.randomUUID()}`,
    party,
    detail,
    source,
    amount,
    message,
    recordedAt
  };

  const response = {
    outcome: PAYMENT_DEMO_OUTCOME,
    status: "simulated",
    mode: "mock",
    processed: false,
    message: "Demo only. No money was transferred.",
    recordedAt,
    payment
  };
  if (idempotentPreviews.size >= 10_000) {
    const oldestKey = idempotentPreviews.keys().next().value;
    if (oldestKey) idempotentPreviews.delete(oldestKey);
  }
  idempotentPreviews.set(idempotencyKey, { createdAt: nowMs, requestHash, response });
  json(res, 200, response);
}

/**
 * Validates VPA syntax and verifies via configured provider (razorpay or cashfree),
 * or returns 503 when no authorized provider with credentials is configured.
 */
async function handleVerifyVpa(body, res) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    json(res, 400, { verified: false, status: "invalid_request", message: "Invalid request body" });
    return;
  }
  const vpa = typeof body.vpa === "string" ? body.vpa.trim() : "";
  if (!vpa || vpa.length > 255 || !VPA_PATTERN.test(vpa)) {
    json(res, 400, { verified: false, status: "invalid_request", message: "A valid UPI ID is required for verification." });
    return;
  }

  if (VPA_VERIFICATION_PROVIDER === "razorpay") {
    const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    if (!keyId || !keySecret) {
      json(res, 503, {
        vpa,
        verified: false,
        status: "unconfigured",
        provider: VPA_VERIFICATION_PROVIDER,
        message: "No authorized VPA verification provider is configured."
      });
      return;
    }
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const apiRes = await fetch("https://api.razorpay.com/v1/payments/validate/vpa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`
        },
        body: JSON.stringify({ vpa }),
        signal: AbortSignal.timeout(5000)
      });
      const data = await apiRes.json().catch(() => null);
      if (!apiRes.ok) {
        json(res, 502, {
          vpa,
          verified: false,
          status: "error",
          provider: "razorpay",
          message: data?.error?.description || "VPA verification provider error."
        });
        return;
      }
      const registeredName = typeof data?.customer_name === "string" ? data.customer_name.trim() : "";
      if (data?.success === true && registeredName) {
        json(res, 200, {
          vpa,
          verified: true,
          status: "verified",
          provider: "razorpay",
          registeredName
        });
        return;
      }
      json(res, 200, {
        vpa,
        verified: false,
        status: "invalid",
        provider: "razorpay",
        message: "UPI ID could not be verified."
      });
      return;
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      json(res, timedOut ? 504 : 502, {
        vpa,
        verified: false,
        status: timedOut ? "timeout" : "error",
        provider: "razorpay",
        message: timedOut ? "VPA verification timed out." : "Could not reach VPA verification provider."
      });
      return;
    }
  }

  if (VPA_VERIFICATION_PROVIDER === "cashfree") {
    const clientId = (process.env.CASHFREE_CLIENT_ID || "").trim();
    const clientSecret = (process.env.CASHFREE_CLIENT_SECRET || "").trim();
    if (!clientId || !clientSecret) {
      json(res, 503, {
        vpa,
        verified: false,
        status: "unconfigured",
        provider: VPA_VERIFICATION_PROVIDER,
        message: "No authorized VPA verification provider is configured."
      });
      return;
    }
    const baseUrl = (process.env.CASHFREE_ENV || "").trim().toLowerCase() === "sandbox"
      ? "https://sandbox.cashfree.com"
      : "https://api.cashfree.com";
    try {
      const apiRes = await fetch(`${baseUrl}/verification/upi`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
          "x-client-secret": clientSecret
        },
        body: JSON.stringify({ vpa }),
        signal: AbortSignal.timeout(5000)
      });
      const data = await apiRes.json().catch(() => null);
      if (!apiRes.ok) {
        json(res, 502, {
          vpa,
          verified: false,
          status: "error",
          provider: "cashfree",
          message: data?.message || "VPA verification provider error."
        });
        return;
      }
      const registeredName = typeof data?.name_at_bank === "string" ? data.name_at_bank.trim() : "";
      if (String(data?.status || "").toUpperCase() === "VALID" && registeredName) {
        json(res, 200, {
          vpa,
          verified: true,
          status: "verified",
          provider: "cashfree",
          registeredName
        });
        return;
      }
      json(res, 200, {
        vpa,
        verified: false,
        status: "invalid",
        provider: "cashfree",
        message: "UPI ID could not be verified."
      });
      return;
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      json(res, timedOut ? 504 : 502, {
        vpa,
        verified: false,
        status: timedOut ? "timeout" : "error",
        provider: "cashfree",
        message: timedOut ? "VPA verification timed out." : "Could not reach VPA verification provider."
      });
      return;
    }
  }

  json(res, 503, {
    vpa,
    verified: false,
    status: "unconfigured",
    provider: VPA_VERIFICATION_PROVIDER,
    message: "No authorized VPA verification provider is configured."
  });
}

const requestHandler = async (req, res) => {
  res.secureTransport = requestIsHttps(req);
  if (FORCE_HTTPS && !requestIsHttps(req)) {
    const location = new URL(req.url, PUBLIC_ORIGIN);
    res.writeHead(308, withSecurityHeaders({
      Location: `${PUBLIC_ORIGIN}${location.pathname}${location.search}`,
      "Cache-Control": "no-store"
    }, false));
    res.end();
    return;
  }

  const urlObj = new URL(req.url, "http://localhost");
  const { pathname } = urlObj;

  if (req.method === "GET" && pathname === "/api/health") {
    json(res, 200, { ok: true, mode: PAYMENT_MODE, time: new Date().toISOString() });
    return;
  }

  if (req.method === "POST" && pathname === "/api/payment/pay") {
    if (!allowPreviewRequest(req, res)) return;
    try {
      const body = await readBody(req);
      handlePay(body, res, req.headers["idempotency-key"]);
    } catch (error) {
      json(res, 400, { message: error.message || "Invalid request" });
    }
    return;
  }

  if (pathname === "/api/upi/verify-vpa") {
    if (req.method !== "POST") {
      json(res, 405, { message: "Method not allowed" });
      return;
    }
    if (!allowVpaVerifyRequest(req, res)) return;
    try {
      const body = await readBody(req);
      await handleVerifyVpa(body, res);
    } catch (error) {
      json(res, 400, { verified: false, status: "invalid_request", message: error.message || "Invalid request" });
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    json(res, 405, { message: "Method not allowed" });
    return;
  }

  serveFile(req, res, pathname);
};

const server = TLS_OPTIONS
  ? https.createServer(TLS_OPTIONS, requestHandler)
  : http.createServer(requestHandler);

server.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`PayFlow server running on ${TLS_OPTIONS ? "https" : "http"}://${HOST}:${PORT} (mode=${PAYMENT_MODE})`);
});
