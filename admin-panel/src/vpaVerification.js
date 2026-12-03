const VPA_PATTERN = /^[a-z0-9._-]{2,}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i;

function unverifiedResult(status, message = "") {
  return {
    status,
    verified: false,
    registeredName: "",
    message
  };
}

/**
 * Queries /api/upi/verify-vpa with timeout and safe fallback handling.
 * Never fabricates or guesses a registered account-holder name.
 */
export async function verifyVpa(vpa, { fetchImpl = globalThis.fetch, timeoutMs = 6000, signal } = {}) {
  const normalizedVpa = typeof vpa === "string" ? vpa.trim() : "";
  if (!normalizedVpa || normalizedVpa.length > 255 || !VPA_PATTERN.test(normalizedVpa)) {
    return unverifiedResult("invalid", "A valid UPI ID is required for verification.");
  }
  if (typeof fetchImpl !== "function") {
    return unverifiedResult("error", "Verification service is unavailable. Showing QR details only.");
  }
  if (signal?.aborted) {
    return unverifiedResult("cancelled");
  }

  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener?.("abort", onExternalAbort, { once: true });
  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl("/api/upi/verify-vpa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vpa: normalizedVpa }),
      signal: controller.signal
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    const payloadStatus = typeof payload?.status === "string" ? payload.status.trim().toLowerCase() : "";
    const accountStatus = typeof payload?.accountStatus === "string" ? payload.accountStatus.trim().toLowerCase() : "";

    if (response.status === 503 || payloadStatus === "unconfigured") {
      return unverifiedResult(
        "unconfigured",
        payload?.message || "No authorized VPA verification provider is configured."
      );
    }

    if (response.status === 408 || response.status === 504) {
      return unverifiedResult("timeout", "VPA verification timed out. Showing QR details only.");
    }

    if (
      response.status === 400
      || payloadStatus === "invalid"
      || payloadStatus === "invalid_request"
      || accountStatus === "invalid"
    ) {
      return unverifiedResult("invalid", payload?.message || "This UPI ID could not be verified.");
    }

    if (!response.ok) {
      return unverifiedResult("error", payload?.message || "VPA verification failed. Showing QR details only.");
    }

    const registeredName = typeof payload?.registeredName === "string"
      ? payload.registeredName.trim().slice(0, 120)
      : "";
    if (payload?.verified === true && registeredName) {
      return {
        status: "verified",
        verified: true,
        registeredName,
        message: "Verified by authorized provider."
      };
    }

    return unverifiedResult("error", "Verification response did not include a confirmed name.");
  } catch (error) {
    if (signal?.aborted && !timedOut) {
      return unverifiedResult("cancelled");
    }
    if (timedOut || error?.name === "AbortError") {
      return unverifiedResult("timeout", "VPA verification timed out. Showing QR details only.");
    }
    return unverifiedResult("error", "Could not reach verification service. Showing QR details only.");
  } finally {
    clearTimeout(timerId);
    signal?.removeEventListener?.("abort", onExternalAbort);
  }
}
