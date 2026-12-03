import test from "node:test";
import assert from "node:assert/strict";
import { parseUpiQr } from "../admin-panel/src/useQrScanner.js";

function tlv(tag, value) {
  return `${tag}${String(value.length).padStart(2, "0")}${value}`;
}

function crc16(text) {
  let crc = 0xffff;
  for (const character of text) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function emvQr({ vpa = "shop@bank", name = "Shop", amount = "40.00", note = "Order 7" } = {}) {
  const account = tlv("00", "A000000677010111") + tlv("01", vpa);
  const additional = tlv("05", "REF-7") + tlv("08", note);
  const payload = tlv("00", "01") + tlv("26", account) + tlv("52", "5411") + tlv("53", "356")
    + (amount ? tlv("54", amount) : "") + tlv("58", "IN") + (name ? tlv("59", name) : "")
    + tlv("62", additional) + "6304";
  return payload + crc16(payload);
}

test("parses UPI intent metadata with name and fixed amount", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank&pn=Shop&am=40.00&cu=INR&tn=Order&tr=R1&mc=5411");
  assert.equal(result.detail, "shop@bank");
  assert.equal(result.name, "Shop");
  assert.equal(result.amount, 40);
  assert.equal(result.note, "Order");
  assert.equal(result.transactionRef, "R1");
  assert.equal(result.merchantCode, "5411");
  assert.equal(result.verified, false);
});

test("accepts a QR without name or mobile and without an amount", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank");
  assert.equal(result.detail, "shop@bank");
  assert.equal(result.name, "");
  assert.equal(result.amount, null);
  assert.equal("phone" in result, false);
});

test("extracts QR payee name and UPI ID regardless of parameter order", () => {
  const nameFirst = parseUpiQr("upi://pay?pn=Market%20Shop&pa=market%40bank");
  const idFirst = parseUpiQr("upi://pay?pa=market%40bank&pn=Market%20Shop");
  for (const result of [nameFirst, idFirst]) {
    assert.equal(result.name, "Market Shop");
    assert.equal(result.detail, "market@bank");
    assert.equal(result.payeeNameProvided, true);
    assert.equal(result.source, "qr");
    assert.equal(result.verified, false);
  }
});

test("safely parses a QR containing only a payee name", () => {
  const result = parseUpiQr("upi://pay?pn=Name%20Only");
  assert.equal(result.name, "Name Only");
  assert.equal(result.payeeNameProvided, true);
  assert.equal(result.detail, "");
  assert.equal(result.verified, false);
});

test("safely parses a supported UPI QR with both payee fields missing", () => {
  const result = parseUpiQr("upi://pay?");
  assert.equal(result.name, "");
  assert.equal(result.payeeNameProvided, false);
  assert.equal(result.detail, "");
  assert.equal(result.verified, false);
  assert.equal(parseUpiQr("upi://pay?pa=&pn=").name, "");
});

test("decodes encoded names and special characters from QR parameters", () => {
  const result = parseUpiQr("upi://pay?pn=Ravi%20%26%20Sons%20%2B%20Cafe&pa=ravi%40bank");
  assert.equal(result.name, "Ravi & Sons + Cafe");
  assert.equal(result.detail, "ravi@bank");
});

test("parses EMV merchant QR fields and validates CRC", () => {
  const qr = emvQr();
  const result = parseUpiQr(qr);
  assert.equal(result.detail, "shop@bank");
  assert.equal(result.name, "Shop");
  assert.equal(result.amount, 40);
  assert.equal(result.merchantCode, "5411");
  assert.equal(result.note, "Order 7");
  assert.equal(result.transactionRef, "REF-7");
  assert.equal(parseUpiQr(`${qr.slice(0, -1)}0`), null);
});

test("accepts an EMV merchant QR without optional payee name, amount, or phone", () => {
  const result = parseUpiQr(emvQr({ name: "", amount: "", note: "" }));
  assert.equal(result.detail, "shop@bank");
  assert.equal(result.name, "");
  assert.equal(result.amount, null);
  assert.equal("phone" in result, false);
});

test("rejects non-UPI, direct-text, malformed, and unsupported amount QRs", () => {
  assert.equal(parseUpiQr("https://example.com"), null);
  assert.equal(parseUpiQr("WIFI:T:WPA;S:network;P:password;;"), null);
  assert.equal(parseUpiQr("shop@bank"), null);
  assert.equal(parseUpiQr("upi://pay?pn=Shop&pa=not-a-vpa"), null);
  assert.equal(parseUpiQr("upi://pay?pa=shop%40bank&am=0"), null);
  assert.equal(parseUpiQr("upi://pay?pa=shop%40bank&am=1.234"), null);
  assert.equal(parseUpiQr("upi://pay?pa=shop%40bank&cu=USD"), null);
});

test("fixture: UPI QR with recipient name and fixed amount", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank&pn=Fixture%20Store&am=40.00");
  assert.equal(result.name, "Fixture Store");
  assert.equal(result.amount, 40);
});

test("fixture: UPI QR without recipient name is accepted", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank&am=12");
  assert.equal(result.name, "");
  assert.equal(result.amount, 12);
});

test("fixture: QR does not invent unavailable mobile details", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank&pn=Fixture%20Shop");
  assert.equal(result.name, "Fixture Shop");
  assert.equal("mobile" in result, false);
  assert.equal("phone" in result, false);
});

test("fixture: variable amount UPI QR leaves amount for manual entry", () => {
  assert.equal(parseUpiQr("upi://pay?pa=shop%40bank").amount, null);
});

test("fixture: merchant EMV QR extracts merchant code", () => {
  const result = parseUpiQr(emvQr());
  assert.equal(result.merchantCode, "5411");
  assert.equal(result.source, "qr");
});

test("fixture: additional UPI QR parameters are preserved", () => {
  const result = parseUpiQr("upi://pay?pa=shop%40bank&pn=Fixture&tn=Order%20A&tr=REF-A&mc=5411&tid=T1&mid=M1");
  assert.equal(result.note, "Order A");
  assert.equal(result.transactionRef, "REF-A");
  assert.equal(result.merchantCode, "5411");
  assert.equal(result.qrParams.tid, "T1");
  assert.equal(result.qrParams.mid, "M1");
});

test("fixture: long valid UPI ID is accepted", () => {
  const vpa = `${"x".repeat(58)}@${"b".repeat(48)}.bank`;
  assert.equal(parseUpiQr(`upi://pay?pa=${encodeURIComponent(vpa)}`).detail, vpa);
});

test("fixture: Gallery parser accepts its labelled UPI sample payload", () => {
  const labelledGalleryFixture = "upi://pay?pa=gallery.fixture%40bank&pn=Gallery%20Fixture&am=7.25";
  assert.equal(parseUpiQr(labelledGalleryFixture).detail, "gallery.fixture@bank");
});

test("fixture: damaged and non-UPI QR payloads are rejected", () => {
  assert.equal(parseUpiQr("upi://pay?pa=broken&am=40"), null);
  assert.equal(parseUpiQr("https://example.com"), null);
});

test("fixture: QR-provided payment-service names remain visible as unverified payee data", () => {
  for (const appName of [
    "Paytm", "Paytm QR", "PhonePe Business", "Google Pay Business", "Paytm Payments",
    "PhonePe QR", "GooglePay_business", "Amazon Pay UPI", "MobiKwik App", "RazorPay Services",
    "  PＡＹＴＭ　Ｐａｙｍｅｎｔｓ  "
  ]) {
    const result = parseUpiQr(`upi://pay?pa=shop%40bank&pn=${encodeURIComponent(appName)}`);
    assert.equal(result.name, appName.normalize("NFKC").trim());
    assert.equal(result.payeeNameProvided, true);
    assert.equal(result.detail, "shop@bank");
    assert.equal(result.qrParams.pa, "shop@bank");
    assert.equal(result.verified, false);
  }
});

test("fixture: provider-like genuine names and merchant labels are retained", () => {
  for (const name of ["Paytm Singh", "PhonePe Traders", "Google Payal", "Pine Labs Retail Store", "Airtel Kumar"]) {
    const result = parseUpiQr(`upi://pay?pa=shop%40bank&pn=${encodeURIComponent(name)}&am=10&tn=Order`);
    assert.equal(result.name, name);
    assert.equal(result.detail, "shop@bank");
    assert.equal(result.amount, 10);
    assert.equal(result.note, "Order");
  }
});

test("handles intent links case-insensitively, strips control characters, and rejects invalid input types", () => {
  const intentResult = parseUpiQr("INTENT://pay?pa=merchant%40ybl&pn=Tea%0A%0D%20Stall&mid=MID01#Intent;scheme=upi;end");
  assert.equal(intentResult.detail, "merchant@ybl");
  assert.equal(intentResult.name, "Tea Stall");
  assert.equal(intentResult.merchantId, "MID01");
  assert.equal(intentResult.verified, false);

  assert.equal(parseUpiQr(null), null);
  assert.equal(parseUpiQr(undefined), null);
  assert.equal(parseUpiQr(""), null);
  assert.equal(parseUpiQr({}), null);
});

test("extracts explicit phone number only when present and never derives it from UPI ID", () => {
  const withPhone = parseUpiQr("upi://pay?pa=shop%40ybl&pn=Shop&phone=%2B919876543210&tid=TID99&tr=REF99&mid=MID99");
  assert.equal(withPhone.phone, "+91 9876543210");
  assert.equal(withPhone.transactionId, "TID99");
  assert.equal(withPhone.transactionRef, "REF99");
  assert.equal(withPhone.merchantId, "MID99");

  const numericVpaWithoutPhone = parseUpiQr("upi://pay?pa=9876543210%40ybl&pn=Shop");
  assert.equal("phone" in numericVpaWithoutPhone, false);
});
