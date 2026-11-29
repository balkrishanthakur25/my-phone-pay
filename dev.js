const { spawn } = require("node:child_process");
const path = require("node:path");

const apiPort = process.env.API_PORT || "4174";
const webPort = process.env.WEB_PORT || "5173";
const webHost = process.env.DEV_HOST || "127.0.0.1";
const node = process.execPath;

const api = spawn(node, [path.join(__dirname, "server.js")], {
  stdio: "inherit",
  env: { ...process.env, HOST: "127.0.0.1", PORT: apiPort }
});

const vite = spawn(node, [
  path.join(__dirname, "node_modules", "vite", "bin", "vite.js"),
  "--host", webHost, "--port", webPort, "--strictPort"
], {
  stdio: "inherit",
  env: { ...process.env, API_PORT: apiPort }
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
