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
  "message": "demo",
  "pin": "1234"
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
