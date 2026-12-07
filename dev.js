const { spawn } = require("node:child_process");
const path = require("node:path");
const net = require("node:net");

const requestedApiPort = Number(process.env.API_PORT || "4174");
const webPort = process.env.WEB_PORT || "5173";
const webHost = process.env.DEV_HOST || "127.0.0.1";
const node = process.execPath;

function isPortAvailable(port) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", (error) => error.code === "EADDRINUSE" ? resolve(false) : reject(error));
    probe.listen(port, "127.0.0.1", () => probe.close((error) => error ? reject(error) : resolve(true)));
  });
}

async function findApiPort() {
  if (!Number.isInteger(requestedApiPort) || requestedApiPort < 1 || requestedApiPort > 65535) {
    throw new Error("API_PORT must be a valid TCP port number.");
  }
  const lastPort = Math.min(requestedApiPort + 20, 65535);
  for (let port = requestedApiPort; port <= lastPort; port += 1) {
    if (await isPortAvailable(port)) return port;
  }
  throw new Error(`No free API port found from ${requestedApiPort} to ${lastPort}.`);
}

async function start() {
  const apiPort = await findApiPort();
  if (apiPort !== requestedApiPort) {
    console.warn(`API port ${requestedApiPort} is busy; using ${apiPort} instead.`);
  }

  const api = spawn(node, [path.join(__dirname, "server.js")], {
    stdio: "inherit",
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(apiPort) }
  });

  const vite = spawn(node, [
    path.join(__dirname, "node_modules", "vite", "bin", "vite.js"),
    "--host", webHost, "--port", webPort
  ], {
    stdio: "inherit",
    env: { ...process.env, API_PORT: String(apiPort) }
  });

  function stop(signal = "SIGTERM") {
    api.kill(signal);
    vite.kill(signal);
  }

  process.on("SIGINT", () => stop("SIGINT"));
  process.on("SIGTERM", () => stop("SIGTERM"));
  vite.on("exit", (code) => {
    api.kill("SIGTERM");
    process.exit(code || 0);
  });
  api.on("exit", (code) => {
    if (code && code !== 0) {
      vite.kill("SIGTERM");
      process.exit(code);
    }
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
