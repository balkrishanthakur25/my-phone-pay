import test from "node:test";
import assert from "node:assert/strict";
import { buildReceiptData, createReceiptImage } from "../admin-panel/src/receipt.js";

test("buildReceiptData includes all QR, recipient, demo transaction, and watermark fields", () => {
  const data = buildReceiptData({
    party: "Apex Store",
    detail: "apex@ybl",
    phone: "+91 9876543210",
    amount: 249.5,
    fullDate: "02 December 2026 at 09:00 PM",
    outcome: "success",
    demoTransactionId: "DEMO-uuid-1234",
    source: "qr",
    currency: "INR",
    merchantCode: "5411",
    merchantId: "MID123",
    transactionRef: "TR123",
    transactionId: "TID123",
    note: "Groceries",
    verified: false
  });

  assert.equal(data.verified, false);
  assert.equal(data.watermarkText, "DEMO / NOT A REAL PAYMENT");
  assert.equal(data.bannerText, "DEMO · NOT A REAL PAYMENT");
  assert.equal(data.recipientName, "Apex Store");
  assert.equal(data.upiId, "apex@ybl");
  assert.equal(data.phoneText, "+91 9876543210");
  assert.equal(data.amountText, "₹249.5");
  assert.equal(data.transactionId, "DEMO-uuid-1234");
  assert.equal(data.statusText, "DEMO SUCCESS · NOT A REAL PAYMENT");
  assert.ok(data.qrInfoLines.some(([k, v]) => k === "Merchant code (mc)" && v === "5411"));
  assert.ok(data.qrInfoLines.some(([k, v]) => k === "Merchant ID (mid)" && v === "MID123"));
  assert.ok(data.qrInfoLines.some(([k, v]) => k === "QR reference (tr)" && v === "TR123"));
  assert.ok(data.qrInfoLines.some(([k, v]) => k === "QR txn ID (tid)" && v === "TID123"));
  assert.ok(data.qrInfoLines.some(([k, v]) => k === "QR note (tn)" && v === "Groceries"));
});

test("buildReceiptData shows explicit unavailable fallbacks when QR omits name or phone", () => {
  const data = buildReceiptData({
    party: "",
    detail: "9876543210@ybl",
    amount: 100,
    source: "qr",
    outcome: "success",
    demoTransactionId: "DEMO-000",
    verified: false
  });

  assert.equal(data.recipientName, "Recipient Name Not Available");
  assert.equal(data.phoneText, "Not included in QR");
  assert.equal(data.watermarkText, "DEMO / NOT A REAL PAYMENT");
});

test("createReceiptImage renders readable canvas text including DEMO watermark", () => {
  const drawnText = [];
  const fakeContext = {
    fillStyle: "",
    font: "",
    lineWidth: 1,
    strokeStyle: "",
    textAlign: "left",
    beginPath() {},
    rect() {},
    roundRect() {},
    fill() {},
    fillRect() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    fillText(text) { drawnText.push(String(text)); }
  };
  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext: () => fakeContext
  };

  const rendered = createReceiptImage(
    {
      party: "Tea Point",
      detail: "tea@ybl",
      amount: 40,
      fullDate: "02 December 2026 at 09:05 PM",
      demoTransactionId: "DEMO-abc",
      outcome: "success",
      source: "qr",
      currency: "INR",
      verified: false
    },
    { createCanvas: () => fakeCanvas, FileClass: null }
  );

  assert.equal(rendered.rendered, true);
  assert.equal(fakeCanvas.width, 900);
  assert.equal(fakeCanvas.height, 1360);
  assert.ok(drawnText.includes("DEMO / NOT A REAL PAYMENT"));
  assert.ok(drawnText.includes("Tea Point"));
  assert.ok(drawnText.some((line) => line.includes("tea@ybl")));
  assert.ok(drawnText.some((line) => line.includes("DEMO-abc")));
});
