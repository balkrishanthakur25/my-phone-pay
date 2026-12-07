import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyVpa } from "../admin-panel/src/vpaVerification.js";

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function unusedPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startServer(envOverrides, t) {
  const port = await unusedPort();
  const env = { ...process.env, HOST: "127.0.0.1", PORT: String(port), PAYMENT_MODE: "mock", NODE_ENV: "test", ...envOverrides };
  for (const [key, value] of Object.entries(envOverrides || {})) {
    if (value === undefined) delete env[key];
  }
  const child = spawn(process.execPath, [path.join(projectRoot, "server.js")], {
    cwd: projectRoot,
    stdio: "ignore",
    env
  });
  t.after(() => child.kill("SIGTERM"));
  const origin = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Server exited with ${child.exitCode}`);
    try {
      const health = await fetch(`${origin}/api/health`);
      if (health.ok) return origin;
    } catch { /* Wait for server startup. */ }
    await delay(30);
  }
  child.kill("SIGKILL");
  throw new Error("Server did not become ready within 3 seconds");
}

test("POST /api/upi/verify-vpa returns 503 unconfigured by default and never fabricates a name", async (t) => {
  const origin = await startServer({ VPA_VERIFICATION_PROVIDER: undefined }, t);

  const response = await fetch(`${origin}/api/upi/verify-vpa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vpa: "rahul.sharma@ybl" })
  });
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.equal(payload.verified, false);
  assert.equal(payload.status, "unconfigured");
  assert.equal(payload.provider, "none");
  assert.equal(payload.vpa, "rahul.sharma@ybl");
  assert.equal("registeredName" in payload, false);
});

test("POST /api/upi/verify-vpa still returns 503 when an unsupported provider name is set", async (t) => {
  const origin = await startServer({ VPA_VERIFICATION_PROVIDER: "cashfree" }, t);
  const response = await fetch(`${origin}/api/upi/verify-vpa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vpa: "shop@okaxis" })
  });
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.equal(payload.verified, false);
  assert.equal(payload.status, "unconfigured");
  assert.equal("registeredName" in payload, false);
});

test("POST /api/upi/verify-vpa validates VPA syntax and rejects non-POST methods", async (t) => {
  const origin = await startServer({ VPA_VERIFICATION_PROVIDER: "none" }, t);

  const getRes = await fetch(`${origin}/api/upi/verify-vpa`);
  assert.equal(getRes.status, 405);

  for (const invalidBody of [{}, { vpa: "" }, { vpa: "not-a-vpa" }, { vpa: "x@b" }]) {
    const res = await fetch(`${origin}/api/upi/verify-vpa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(invalidBody)
    });
    assert.equal(res.status, 400);
    const payload = await res.json();
    assert.equal(payload.verified, false);
    assert.equal(payload.status, "invalid_request");
  }
});

test("verifyVpa handles 503 unconfigured responses without fabricating a name", async () => {
  const result = await verifyVpa("shop@ybl", {
    fetchImpl: async () => new Response(JSON.stringify({
      vpa: "shop@ybl",
      verified: false,
      status: "unconfigured",
      provider: "none",
      message: "No authorized VPA verification provider is configured."
    }), { status: 503, headers: { "Content-Type": "application/json" } })
  });
  assert.deepEqual(result, {
    status: "unconfigured",
    verified: false,
    registeredName: "",
    message: "No authorized VPA verification provider is configured."
  });
});

test("verifyVpa handles timeout responses safely", async () => {
  const result = await verifyVpa("shop@ybl", {
    timeoutMs: 25,
    fetchImpl: (_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => {
        const err = new Error("Aborted");
        err.name = "AbortError";
        reject(err);
      });
    })
  });
  assert.equal(result.status, "timeout");
  assert.equal(result.verified, false);
  assert.equal(result.registeredName, "");
});

test("verifyVpa handles invalid VPA and invalid provider responses safely", async () => {
  const badSyntax = await verifyVpa("invalid-vpa", {
    fetchImpl: async () => {
      throw new Error("Should not fetch invalid VPA");
    }
  });
  assert.equal(badSyntax.status, "invalid");
  assert.equal(badSyntax.verified, false);
  assert.equal(badSyntax.registeredName, "");

  const serverInvalid = await verifyVpa("shop@ybl", {
    fetchImpl: async () => new Response(JSON.stringify({
      verified: false,
      status: "INVALID",
      message: "UPI ID is inactive."
    }), { status: 200, headers: { "Content-Type": "application/json" } })
  });
  assert.equal(serverInvalid.status, "invalid");
  assert.equal(serverInvalid.verified, false);
  assert.equal(serverInvalid.registeredName, "");
  assert.equal(serverInvalid.message, "UPI ID is inactive.");
});

test("verifyVpa rejects incomplete verified responses and handles network errors safely", async () => {
  const missingName = await verifyVpa("shop@ybl", {
    fetchImpl: async () => new Response(JSON.stringify({
      verified: true,
      registeredName: "   "
    }), { status: 200, headers: { "Content-Type": "application/json" } })
  });
  assert.equal(missingName.status, "error");
  assert.equal(missingName.verified, false);
  assert.equal(missingName.registeredName, "");

  const networkFail = await verifyVpa("shop@ybl", {
    fetchImpl: async () => {
      throw new Error("ECONNREFUSED");
    }
  });
  assert.equal(networkFail.status, "error");
  assert.equal(networkFail.verified, false);
  assert.equal(networkFail.registeredName, "");
});
