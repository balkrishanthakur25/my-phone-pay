import test from "node:test";
import assert from "node:assert/strict";
import {
  createScanSessionGuard,
  getCameraErrorStatus,
  parseUpiQr
} from "../admin-panel/src/useQrScanner.js";

test("maps camera permission denied and device errors to clear user messages", () => {
  assert.match(getCameraErrorStatus("NotAllowedError"), /permission denied/i);
  assert.match(getCameraErrorStatus("PermissionDeniedError"), /permission denied/i);
  assert.match(getCameraErrorStatus("NotFoundError"), /Camera nahi mila/i);
  assert.match(getCameraErrorStatus("NotReadableError"), /kisi aur app/i);
  assert.match(getCameraErrorStatus("SecurityError"), /HTTPS/i);
  assert.match(getCameraErrorStatus("OverconstrainedError"), /resolution/i);
});

test("prevents duplicate scans in a session and allows multiple sequential scans after reset", () => {
  const guard = createScanSessionGuard();
  const qr1 = "upi://pay?pa=first%40ybl&pn=First%20Shop";
  const qr2 = "upi://pay?pa=second%40ybl&pn=Second%20Shop";

  assert.equal(guard.isLocked(), false);
  assert.equal(guard.claim(qr1), true);
  assert.equal(guard.isLocked(), true);
  // Duplicate frame or concurrent scan must be blocked
  assert.equal(guard.claim(qr1), false);
  assert.equal(guard.claim(qr2), false);

  // Resetting (e.g., Rescan or re-opening scanner) allows scanning another QR
  guard.reset();
  assert.equal(guard.isLocked(), false);
  assert.equal(guard.claim(qr2), true);
  assert.equal(parseUpiQr(guard.getLastPayload()).detail, "second@ybl");
});
