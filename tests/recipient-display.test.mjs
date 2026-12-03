import test from "node:test";
import assert from "node:assert/strict";
import { parseUpiQr } from "../admin-panel/src/useQrScanner.js";
import {
  UNAVAILABLE_RECIPIENT_NAME,
  getRecipientDisplayInfo,
  getRecipientDisplayName
} from "../admin-panel/src/recipientDisplay.js";

test("displays QR payee name clearly as unverified when pn is present", () => {
  const parsed = parseUpiQr("upi://pay?pa=rahul.store%40ybl&pn=Rahul%20General%20Store&am=150");
  const display = getRecipientDisplayInfo({
    name: parsed.name,
    detail: parsed.detail,
    source: parsed.source,
    vpaVerification: { status: "unconfigured", verified: false, registeredName: "" }
  });

  assert.equal(display.displayName, "Rahul General Store");
  assert.equal(display.nameAvailable, true);
  assert.equal(display.isVerified, false);
  assert.equal(display.label, "QR Payee Name (Unverified)");
  assert.equal(display.detailLabel, "UPI ID (Unverified)");
  assert.equal(display.detail, "rahul.store@ybl");
});

test("displays 'Recipient Name Not Available' and never guesses a name when pn is missing", () => {
  const parsed = parseUpiQr("upi://pay?pa=john.doe%40ybl&cu=INR");
  assert.equal(parsed.name, "");
  assert.equal(parsed.detail, "john.doe@ybl");

  for (const status of ["idle", "checking", "unconfigured", "timeout", "invalid", "error"]) {
    const display = getRecipientDisplayInfo({
      name: parsed.name,
      detail: parsed.detail,
      source: parsed.source,
      vpaVerification: { status, verified: false, registeredName: "" }
    });

    assert.equal(display.displayName, UNAVAILABLE_RECIPIENT_NAME);
    assert.equal(display.displayName, "Recipient Name Not Available");
    assert.equal(display.nameAvailable, false);
    assert.equal(display.isVerified, false);
    assert.equal(display.detail, "john.doe@ybl");
  }
});

test("getRecipientDisplayName returns explicit fallback for blank or non-string names", () => {
  assert.equal(getRecipientDisplayName("  Apex Mart  "), "Apex Mart");
  assert.equal(getRecipientDisplayName(""), "Recipient Name Not Available");
  assert.equal(getRecipientDisplayName("   "), "Recipient Name Not Available");
  assert.equal(getRecipientDisplayName(null), "Recipient Name Not Available");
});

test("never marks a name as verified unless an authorized verification supplies a non-empty registeredName", () => {
  const spoofed = getRecipientDisplayInfo({
    name: "Shop QR",
    detail: "shop@bank",
    source: "qr",
    vpaVerification: { status: "verified", verified: true, registeredName: "   " }
  });
  assert.equal(spoofed.isVerified, false);
  assert.equal(spoofed.displayName, "Shop QR");
  assert.equal(spoofed.label, "QR Payee Name (Unverified)");

  const verified = getRecipientDisplayInfo({
    name: "",
    detail: "shop@bank",
    source: "qr",
    vpaVerification: { status: "verified", verified: true, registeredName: "SHOP LEGAL ENTITY" }
  });
  assert.equal(verified.isVerified, true);
  assert.equal(verified.nameAvailable, true);
  assert.equal(verified.displayName, "SHOP LEGAL ENTITY");
  assert.equal(verified.label, "Verified Payee Name");
});
