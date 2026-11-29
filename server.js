const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 4173);
const PAYMENT_MODE = (process.env.PAYMENT_MODE || "mock").toLowerCase();
const STATIC_ROOT = path.join(__dirname, "admin-panel");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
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

function createReference() {
  return `PFL${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 900 + 100)}`;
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
        res.writeHead(200, {
          "Content-Type": MIME[".html"],
          "Content-Length": data.length
        });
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
      const headers = {
        "Content-Type": type,
        "Content-Length": data.length
      };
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

function handlePay(body, res) {
  const amount = Number(body.amount);
  const party = String(body.party || "").trim();
  const detail = String(body.detail || "").trim();

  if (!party) {
    json(res, 400, { message: "Payee missing" });
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    json(res, 400, { message: "Invalid amount" });
    return;
  }
  if (PAYMENT_MODE !== "mock") {
    json(res, 501, {
      message: "Gateway mode not configured on server",
      mode: PAYMENT_MODE
    });
    return;
  }

  const reference = createReference();
  const timestamp = new Date().toISOString();
  const digest = crypto
    .createHash("sha256")
    .update(`${party}|${amount}|${detail}|${timestamp}`)
    .digest("hex")
    .slice(0, 12);

  json(res, 200, {
    success: true,
    mode: "mock",
    reference,
    timestamp,
    receiptId: `RCPT-${digest.toUpperCase()}`
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000");
  }
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const { pathname } = urlObj;

  if (req.method === "GET" && pathname === "/api/health") {
    json(res, 200, { ok: true, mode: PAYMENT_MODE, time: new Date().toISOString() });
    return;
  }

  if (req.method === "POST" && pathname === "/api/payment/pay") {
    try {
      const body = await readBody(req);
      handlePay(body, res);
    } catch (error) {
      json(res, 400, { message: error.message || "Invalid request" });
    }
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    json(res, 405, { message: "Method not allowed" });
    return;
  }

  serveFile(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`PayFlow server running on http://${HOST}:${PORT} (mode=${PAYMENT_MODE})`);
});
