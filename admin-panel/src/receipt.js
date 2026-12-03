import { getRecipientDisplayName } from "./recipientDisplay.js";

/**
 * Builds structured, verifiable receipt data without fabricating missing fields.
 */
export function buildReceiptData(payment = {}) {
  const verified = payment?.verified === true;
  const isQr = payment?.source === "qr";
  const outcomeLabel = String(payment?.outcome || "success").toUpperCase();
  const qrInfoLines = [];
  if (payment?.currency) qrInfoLines.push(["Currency", String(payment.currency)]);
  if (payment?.merchantCode) qrInfoLines.push(["Merchant code (mc)", String(payment.merchantCode)]);
  if (payment?.merchantId) qrInfoLines.push(["Merchant ID (mid)", String(payment.merchantId)]);
  if (payment?.transactionRef) qrInfoLines.push(["QR reference (tr)", String(payment.transactionRef)]);
  if (payment?.transactionId && payment.transactionId !== payment.transactionRef) {
    qrInfoLines.push(["QR txn ID (tid)", String(payment.transactionId)]);
  }
  if (payment?.note) qrInfoLines.push(["QR note (tn)", String(payment.note)]);
  if (isQr && !qrInfoLines.length) {
    qrInfoLines.push(["QR metadata", "None included"]);
  }

  return {
    verified,
    headerSubtitle: verified ? "PAYMENT RECEIPT" : "DEMO PREVIEW",
    bannerText: verified ? "PAYMENT VERIFIED" : "DEMO · NOT A REAL PAYMENT",
    watermarkText: verified ? "" : "DEMO / NOT A REAL PAYMENT",
    recipientLabel: !verified && isQr && payment?.party ? "QR PAYEE NAME · UNVERIFIED" : "RECIPIENT",
    recipientName: getRecipientDisplayName(payment?.party),
    upiId: String(payment?.detail || "Recipient details unavailable · unverified"),
    phoneText: payment?.phone ? String(payment.phone) : (isQr ? "Not included in QR" : "Not available"),
    amountText: `₹${Number(payment?.amount || 0).toLocaleString("en-IN")}`,
    dateTime: String(payment?.fullDate || "Time unavailable"),
    statusText: verified
      ? "Verified by payment provider"
      : `DEMO ${outcomeLabel} · NOT A REAL PAYMENT`,
    transactionId: verified
      ? String(payment?.transactionId || "Not provided")
      : String(payment?.demoTransactionId || "Not available"),
    upiReference: verified ? String(payment?.upiReference || "Not provided") : "None",
    qrInfoLines
  };
}

/**
 * Renders a high-contrast, Android-readable PNG receipt with a prominent DEMO watermark.
 */
export function createReceiptImage(
  payment,
  {
    createCanvas = () => document.createElement("canvas"),
    FileClass = globalThis.File
  } = {}
) {
  try {
    const canvas = createCanvas();
    if (!canvas) return null;
    canvas.width = 900;
    canvas.height = 1360;
    const context = canvas.getContext("2d");
    if (!context) return null;

    const data = buildReceiptData(payment);
    const fillRoundedRect = (x, y, width, height, radius) => {
      context.beginPath();
      if (typeof context.roundRect === "function") context.roundRect(x, y, width, height, radius);
      else context.rect(x, y, width, height);
      context.fill();
    };

    context.fillStyle = "#f5f5f7";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#101116";
    context.fillRect(0, 0, canvas.width, 180);
    context.fillStyle = "#ffffff";
    context.font = "700 44px Arial, sans-serif";
    context.fillText("PayFlow", 58, 76);
    context.font = "600 24px Arial, sans-serif";
    context.fillStyle = "#b8bac7";
    context.fillText(data.headerSubtitle, 58, 124);

    context.fillStyle = data.verified ? "#168344" : "#9b5400";
    fillRoundedRect(58, 210, 784, 82, 18);
    context.fillStyle = "#ffffff";
    context.font = "700 28px Arial, sans-serif";
    context.fillText(data.bannerText, 84, 260);

    context.fillStyle = "#ffffff";
    fillRoundedRect(58, 322, 784, 880, 24);

    context.fillStyle = "#727581";
    context.font = "700 22px Arial, sans-serif";
    context.fillText(data.recipientLabel, 92, 378);
    context.fillStyle = "#17181d";
    context.font = "700 34px Arial, sans-serif";
    context.fillText(data.recipientName.slice(0, 34), 92, 428, 716);

    context.fillStyle = "#4d515e";
    context.font = "24px Arial, sans-serif";
    context.fillText(`UPI ID: ${data.upiId.slice(0, 44)}`, 92, 474, 716);
    context.fillText(`Phone: ${data.phoneText}`, 92, 514, 716);

    context.strokeStyle = "#e3e4e8";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(92, 548);
    context.lineTo(808, 548);
    context.stroke();

    context.fillStyle = "#727581";
    context.font = "700 22px Arial, sans-serif";
    context.fillText(data.verified ? "AMOUNT" : "DEMO AMOUNT · NOT TRANSFERRED", 92, 598);
    context.fillStyle = "#17181d";
    context.font = "700 56px Arial, sans-serif";
    context.fillText(data.amountText, 92, 668, 716);

    context.fillStyle = "#4d515e";
    context.font = "24px Arial, sans-serif";
    context.fillText(`Status: ${data.statusText}`, 92, 724, 716);
    context.fillText(`Date & Time: ${data.dateTime}`, 92, 766, 716);
    context.fillText(`Demo Transaction ID: ${data.transactionId}`, 92, 808, 716);
    context.fillText(`UPI Reference: ${data.upiReference}`, 92, 850, 716);

    if (data.qrInfoLines.length) {
      context.strokeStyle = "#e3e4e8";
      context.beginPath();
      context.moveTo(92, 886);
      context.lineTo(808, 886);
      context.stroke();

      context.fillStyle = "#727581";
      context.font = "700 21px Arial, sans-serif";
      context.fillText("QR INFORMATION (UNVERIFIED)", 92, 930);

      context.fillStyle = "#4d515e";
      context.font = "22px Arial, sans-serif";
      data.qrInfoLines.slice(0, 6).forEach(([label, val], idx) => {
        context.fillText(`${label}: ${String(val).slice(0, 46)}`, 92, 970 + idx * 36, 716);
      });
    }

    if (data.watermarkText) {
      context.save();
      context.translate(canvas.width / 2, 740);
      context.rotate(-Math.PI / 7);
      context.fillStyle = "rgba(155, 84, 0, 0.14)";
      context.font = "800 50px Arial, sans-serif";
      context.textAlign = "center";
      context.fillText(data.watermarkText, 0, 0);
      context.restore();
    }

    context.fillStyle = "#555965";
    context.font = "22px Arial, sans-serif";
    context.fillText(
      data.verified
        ? "Verified transaction information supplied by the provider."
        : "Simulated demo result only. This is not proof of a bank payment.",
      58,
      1258,
      784
    );
    context.fillText("No UPI PIN is collected or stored by PayFlow.", 58, 1298, 784);

    if (typeof canvas.toDataURL !== "function" || typeof FileClass !== "function") {
      return { data, rendered: true };
    }
    const dataUrl = canvas.toDataURL("image/png");
    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new FileClass([bytes], data.verified ? "payflow-receipt.png" : "payflow-demo-preview.png", { type: "image/png" });
  } catch {
    return null;
  }
}
