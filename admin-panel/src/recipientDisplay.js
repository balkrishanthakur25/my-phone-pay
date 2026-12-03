export const UNAVAILABLE_RECIPIENT_NAME = "Recipient Name Not Available";

/**
 * Returns the trimmed recipient name or the explicit unavailable fallback.
 * Never fabricates or guesses a name from a UPI ID or mobile number.
 */
export function getRecipientDisplayName(name) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  return cleanName || UNAVAILABLE_RECIPIENT_NAME;
}

/**
 * Resolves safe display metadata for PayScreen without marking unverified
 * QR or manual names as bank verified.
 */
export function getRecipientDisplayInfo({
  name = "",
  detail = "",
  source = "",
  vpaVerification = null
} = {}) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanDetail = typeof detail === "string" ? detail.trim() : "";
  const verifiedName = vpaVerification?.verified === true && typeof vpaVerification.registeredName === "string"
    ? vpaVerification.registeredName.trim()
    : "";

  if (verifiedName) {
    return {
      displayName: verifiedName,
      nameAvailable: true,
      isVerified: true,
      label: "Verified Payee Name",
      detailLabel: source === "qr" ? "UPI ID (Verified)" : "Recipient detail (Verified)",
      detail: cleanDetail
    };
  }

  return {
    displayName: cleanName || UNAVAILABLE_RECIPIENT_NAME,
    nameAvailable: Boolean(cleanName),
    isVerified: false,
    label: source === "qr" ? "QR Payee Name (Unverified)" : "Recipient Name (Unverified)",
    detailLabel: source === "qr" ? "UPI ID (Unverified)" : "Recipient detail",
    detail: cleanDetail
  };
}
