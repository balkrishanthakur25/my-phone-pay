# PayFlow demo

PayFlow is a mobile-first React UPI interaction prototype. It can scan supported UPI QR codes, decode a UPI ID, and save a clearly marked demo preview. The frontend uses React and Vite; the separate payment preview API remains on Node.js.

**No bank or payment provider is connected. No money is sent. The app does not ask for or store a UPI PIN.** Demo previews have no transaction ID and are not payment receipts or proof of payment.

## Run locally

```bash
npm run dev
```

Open `http://localhost:5173`. Browsers treat loopback localhost as a secure context for camera APIs, although the address bar can still label plain HTTP as “Not secure.” This local development URL is not a public production endpoint. Do not use a self-signed certificate to represent a public site. Camera access from another device requires a trusted certificate for a real hostname.

The development API remains HTTP on loopback port 4174 and is reachable by the frontend only through Vite's same-origin `/api` proxy. For phone testing, use a real domain with a certificate trusted by that device, then run:

```bash
DEV_HOST=0.0.0.0 HTTPS_CERT=/path/to/dev-cert.pem HTTPS_KEY=/path/to/dev-key.pem npm run dev
```

Open `https://<trusted-hostname>:5173` on the phone. Vite proxies `/api` to the local Node API on port 4174.

For a production build, run `npm start`. This builds the React app and serves it with the API on HTTP port 4173 by default. On Render, bind the web service to `0.0.0.0` and its `PORT`; Render terminates TLS, provisions and renews its trusted certificates, and redirects HTTP to HTTPS at its edge, so leave `FORCE_HTTPS=false` there. Enable `ENABLE_HSTS=true` only after the public HTTPS domain is working. On a different trusted TLS-terminating proxy that forwards HTTP to the app without doing its own redirect, configure `PUBLIC_ORIGIN=https://your-domain.example` and `FORCE_HTTPS=true`; the app trusts `X-Forwarded-Proto` only in this explicitly configured mode. For direct Node TLS hosting, provide matching `TLS_CERT` and `TLS_KEY` files and configure the web server/load balancer to redirect its HTTP listener to HTTPS. A publicly trusted certificate and automatic renewal must be configured at the host or certificate manager for the real domain; this repository has no domain, DNS, or hosting-provider configuration to provision one.

Optional environment settings are listed in `.env.example`:

- `HOST` (default `127.0.0.1` for production)
- `PORT` (default `4173` for production)
- `API_PORT` (default `4174` for `npm run dev`)
- `WEB_PORT` (default `5173` for `npm run dev`)
- `DEV_HOST` (default `127.0.0.1`; use `0.0.0.0` only for network-device testing)
- `DEV_ALLOWED_HOSTS` (optional comma-separated development hostnames, when required)
- `HTTPS_CERT` and `HTTPS_KEY` (optional Vite certificate and private key for a trusted real hostname)
- `TLS_CERT` and `TLS_KEY` (optional production Node-server certificate and private key)
- `FORCE_HTTPS` (default `false`; redirects to `PUBLIC_ORIGIN` when the trusted proxy does not report HTTPS)
- `PUBLIC_ORIGIN` (canonical HTTPS origin required when `FORCE_HTTPS=true`)
- `ENABLE_HSTS` (default `false`; enable only after HTTPS works on the stable public domain)
- `PAYMENT_MODE` (default `mock`)

## Demo payment API

`GET /api/health` reports the current mode. `POST /api/payment/pay` accepts a payee label, amount, and optional detail/message. In `mock` mode it returns `status: "simulated"`, `processed: false`, and `mode: "mock"`; it does not create a transaction ID or indicate a successful bank transfer. It never accepts a PIN.

Any non-mock `PAYMENT_MODE` returns an unavailable response until an authorized payment provider is configured. Real payments require provider credentials, an approved checkout/authentication flow, verified server-side transaction status, and webhook verification. Do not add PIN or OTP collection to this app.
