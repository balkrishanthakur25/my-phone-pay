# PayFlow Setup

## 1) Start app

```bash
npm start
```

App URL:

```text
http://localhost:4173
```

## 2) Environment (optional)

Create `.env` from `.env.example`:

```bash
cp .env.example .env
```

Supported variables:

- `HOST` (default `0.0.0.0`)
- `PORT` (default `4173`)
- `PAYMENT_MODE` (default `mock`)

## 3) Payment API

Health check:

```text
GET /api/health
```

Payment:

```text
POST /api/payment/pay
```

Payload:

```json
{
  "party": "Test User",
  "amount": 1,
  "detail": "test@upi",
  "message": "demo"
}
```

Response:

```json
{
  "success": true,
  "mode": "mock",
  "reference": "PFLxxxx",
  "timestamp": "2026-03-06T...",
  "receiptId": "RCPT-..."
}
```


## Install on a phone

The app is a Progressive Web App (PWA). For installation on a phone, deploy it to a public HTTPS origin with a valid TLS certificate; `http://localhost:4173` is only installable on the same computer and is not a phone-install URL.

- **Android / Chrome:** open the HTTPS app URL, wait for it to finish loading, then tap the in-app Install button when it appears or choose **Install app** from Chrome's menu.
- **iPhone / Safari:** open the HTTPS app URL, tap **Share**, then **Add to Home Screen**.

The app is labeled as a demo; `PAYMENT_MODE=mock` does not transfer real money and never asks for or transmits a UPI PIN.


## Deploy online with HTTPS (Render)

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint**, connect this repository, and select `render.yaml`.
3. Review the service and deploy it. Render will provide an `https://…onrender.com` URL and manage TLS.
4. Open that HTTPS URL on your phone and install using the Android Chrome or iPhone Safari steps above.

This deployment remains a clearly labeled mock demo. It has no real payment gateway. Do not change `PAYMENT_MODE=mock` to a live mode unless a supported payment provider has been integrated and verified.
