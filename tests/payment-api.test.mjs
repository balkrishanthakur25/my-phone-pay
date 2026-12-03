import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function unusedPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startApi(outcome, t) {
  const port = await unusedPort();
  const child = spawn(process.execPath, [path.join(projectRoot, "server.js")], {
    cwd: projectRoot,
    stdio: "ignore",
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), PAYMENT_MODE: "mock", PAYMENT_DEMO_OUTCOME: outcome }
  });
  t.after(() => child.kill("SIGTERM"));
  const origin = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`API server exited with ${child.exitCode}`);
    try {
      const health = await fetch(`${origin}/api/health`);
      if (health.ok) return origin;
    } catch { /* Wait for the child server to bind. */ }
    await delay(30);
  }
  child.kill("SIGKILL");
  throw new Error("API server did not become ready within 3 seconds");
}

for (const outcome of ["success", "failed", "pending", "cancelled"]) {
  test(`payment API returns a valid ${outcome} demo result without processing money`, async (t) => {
    const origin = await startApi(outcome, t);
    const headers = { "Content-Type": "application/json", "Idempotency-Key": `test-${outcome}-attempt-01` };
    const body = { party: "Shop", detail: "shop@bank", amount: 125.5, source: "manual" };
    const response = await fetch(`${origin}/api/payment/pay`, { method: "POST", headers, body: JSON.stringify(body) });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.outcome, outcome);
    assert.equal(payload.mode, "mock");
    assert.equal(payload.status, "simulated");
    assert.equal(payload.processed, false);
    assert.match(payload.payment.demoTransactionId, /^DEMO-/);
    assert.equal(payload.payment.amount, body.amount);
    assert.equal(payload.payment.party, body.party);

    const repeatedResponse = await fetch(`${origin}/api/payment/pay`, { method: "POST", headers, body: JSON.stringify(body) });
    assert.deepEqual(await repeatedResponse.json(), payload);
    const mismatch = await fetch(`${origin}/api/payment/pay`, {
      method: "POST", headers,
      body: JSON.stringify({ ...body, amount: 200 })
    });
    assert.equal(mismatch.status, 409);
  });
}

test("payment API rejects PIN input and invalid amounts rather than returning success", async (t) => {
  const origin = await startApi("success", t);
  const invalidRequests = [
    { body: { party: "Shop", detail: "shop@bank", amount: 10, pin: "1234" }, key: "reject-pin-attempt" },
    { body: { party: "Shop", detail: "shop@bank", amount: 0 }, key: "reject-zero-attempt" }
  ];
  for (const { body, key } of invalidRequests) {
    const response = await fetch(`${origin}/api/payment/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body)
    });
    assert.equal(response.ok, false);
    assert.notEqual((await response.json()).outcome, "success");
  }
});
