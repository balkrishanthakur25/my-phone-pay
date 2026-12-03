# PayFlow Demo

PayFlow is a mobile-first React/Vite UPI QR interaction demo with a Node.js mock API. It is not a payment service: **no real money moves, no bank or payment provider is connected, and the app does not request, send, or store a UPI PIN or OTP.** Every completed attempt is labelled DEMO and is not proof of a bank transaction.

## QR scanning and recipient data

The scanner accepts supported `upi://pay?...` payloads, UPI `intent://` links, and UPI merchant EMV TLV payloads with a valid CRC. It validates the UPI address and INR currency and reads available fields such as `pa`, `pn`, `am`, `cu`, `tn`, `tr`/`tid`, `mc`, and `mid`. A missing name or amount does not invalidate an otherwise supported UPI QR. Fixed QR amounts are shown as read-only; if the QR has no amount, enter one on Amount Entry.

A valid camera or Gallery scan goes directly to Amount Entry. The app does not look up recipient accounts or phone numbers. A name present in the QR is unverified; known payment-app/provider labels are omitted, and the existing fallback plus UPI ID is shown instead. No mobile number is inferred or fabricated.

Camera scanning uses the browser's `BarcodeDetector` when available, with `jsQR` fallback; Gallery decoding uses `jsQR` and a ZXing fallback with rotation and contrast retries. Camera permission, focus, and torch support depend on the browser/device. The camera-switch control is in the scanner header; Gallery and Flash are the two bottom controls. The camera is stopped when leaving the scanner or after a successful scan.

## Demo payment behavior

After reviewing the recipient and amount, select **Confirm demo payment**. The app shows a processing screen while `/api/payment/pay` responds. It never asks for PIN/OTP. The backend returns `mode: "mock"`, `status: "simulated"`, and `processed: false`, with a generated `DEMO-…` transaction ID and one configured demo outcome:

- `success`: show the DEMO success screen, save a demo history record, and play a short synthesized WebAudio chime after backend confirmation.
- `failed`: show the DEMO failed screen.
- `pending`: show the DEMO pending screen.
- `cancelled`: show the DEMO cancelled screen.

No success sound is played for failed, pending, or cancelled outcomes. Audio is best-effort and depends on browser audio support/permission. The success screen and shared/downloaded receipt identify the result as simulated and say no money moved; the DEMO ID is not a UPI/bank transaction reference. Requests require an `Idempotency-Key`; the same key and same request return the same response for 15 minutes, while using that key with different details is rejected. The API is limited to 30 preview requests per client IP per minute in this single-process server.

`PAYMENT_MODE` must remain `mock` for this demo. Any other value returns an unavailable response; no gateway, checkout, PIN/OTP collection, or real payment path is implemented.

## Local development

Use Node.js 20.19 or newer in the 20.x line, or 22.12 or newer in the 22.x line (Vite 7 requirement). Install dependencies and start the Vite frontend plus local Node API:

```bash
npm ci --include=dev
npm test
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). If that frontend port is already occupied, Vite automatically selects the next available port. The API runs on loopback port 4174 and Vite proxies `/api` to it. Browsers allow camera access on localhost. For camera testing on another device, use a hostname with a certificate trusted by that device; do not expose plain HTTP as a public camera endpoint.

To create and run the production build locally:

```bash
npm run build
npm start
```

The production server uses `PORT` (default 4173) and `HOST` (default `127.0.0.1`). `npm start` also builds before starting the server.

## Environment variables

Copy `.env.example` to `.env` for local overrides. `.env` contains local settings and must not be committed. `.env.example` contains placeholders/defaults only.

- `PAYMENT_MODE`: defaults to `mock`; keep this value for the demo.
- `PAYMENT_DEMO_OUTCOME`: defaults to `success`; allowed values are `success`, `failed`, `pending`, or `cancelled`. This selects a mock response for UI verification; it does not represent a real transaction.
- `HOST`, `PORT`: production Node server bind address/port; defaults are `127.0.0.1` and `4173`.
- `API_PORT`, `WEB_PORT`, `DEV_HOST`, `DEV_ALLOWED_HOSTS`: local development API/frontend ports and Vite host settings; defaults are `4174`, `5173`, and `127.0.0.1` (no allowed-host override).
- `HTTPS_CERT`, `HTTPS_KEY`: optional Vite development TLS certificate and key; set both to use HTTPS locally.
- `TLS_CERT`, `TLS_KEY`: optional direct Node server TLS certificate and key; set both together.
- `FORCE_HTTPS`: defaults to `false`; use only behind a trusted TLS-terminating proxy that forwards the original protocol.
- `PUBLIC_ORIGIN`: required canonical HTTPS origin when `FORCE_HTTPS=true`.
- `ENABLE_HSTS`: defaults to `false`; enable only after the public HTTPS domain is working.

## Render deployment

The repository's `render.yaml` defines a Node web service. In Render, connect the repository and create/update the Blueprint service from that file. Its configured build command is `npm ci --include=dev && npm run build`, start command is `node server.js`, health check is `/api/health`, and Node version is 20. Render supplies `PORT`; the service binds to `0.0.0.0` and sets `PAYMENT_MODE=mock`. Render terminates HTTPS, so leave `FORCE_HTTPS=false` and do not set `PUBLIC_ORIGIN` for this service. Optionally set `PAYMENT_DEMO_OUTCOME` to one of the four mock outcomes above to inspect another demo state.

Do not add credentials or a real payment provider to this demo. Never commit `.env`, private keys, or secrets. The service-worker cache is versioned and the app registers it in production for PWA support.

## Checks

```bash
npm test
npm run build
```
