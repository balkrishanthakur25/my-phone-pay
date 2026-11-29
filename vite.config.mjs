import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const certificate = process.env.HTTPS_CERT;
const privateKey = process.env.HTTPS_KEY;
if (Boolean(certificate) !== Boolean(privateKey)) {
  throw new Error("Set both HTTPS_CERT and HTTPS_KEY to enable Vite HTTPS.");
}
const https = certificate && privateKey ? {
  cert: fs.readFileSync(certificate),
  key: fs.readFileSync(privateKey)
} : undefined;

export default defineConfig({
  root: path.join(projectRoot, "admin-panel"),
  publicDir: path.join(projectRoot, "admin-panel", "public"),
  server: {
    host: process.env.DEV_HOST || "127.0.0.1",
    https,
    allowedHosts: process.env.DEV_ALLOWED_HOSTS
      ? process.env.DEV_ALLOWED_HOSTS.split(",").map((host) => host.trim()).filter(Boolean)
      : undefined,
    headers: {
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(self), microphone=(), geolocation=()"
    },
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.API_PORT || "4174"}`,
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: path.join(projectRoot, "dist"),
    emptyOutDir: true
  }
});
