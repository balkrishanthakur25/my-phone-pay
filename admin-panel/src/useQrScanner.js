import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

function crc16Ccitt(text) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i += 1) {
    crc ^= text.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function parseTlv(text) {
  const result = {};
  let i = 0;
  for (; i + 4 <= text.length;) {
    const id = text.slice(i, i + 2);
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(text.slice(i + 2, i + 4)) || Object.hasOwn(result, id)) return null;
    const length = Number(text.slice(i + 2, i + 4));
    const start = i + 4;
    const end = start + length;
    if (end > text.length) return null;
    result[id] = text.slice(start, end);
    i = end;
  }
  return i === text.length ? result : null;
}

function validVpa(vpa) {
  return typeof vpa === "string" && vpa.length <= 255 && /^[a-z0-9._-]{2,}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(vpa);
}

function recipientName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .slice(0, 120);
}

/**
 * Validates and formats an explicitly provided phone number from QR metadata.
 * Never derives or guesses a phone number from a UPI ID.
 */
function extractExplicitPhone(value) {
  const cleaned = String(value || "").replace(/[\s()-]/g, "").trim();
  if (!cleaned) return "";
  const match = cleaned.match(/^(?:\+?91)?([6-9]\d{9})$/);
  return match ? `+91 ${match[1]}` : "";
}

export function getCameraErrorStatus(errorName) {
  if (errorName === "NotAllowedError" || errorName === "PermissionDeniedError") {
    return "Camera permission denied. Browser settings me allow karein ya Upload QR use karein.";
  }
  if (errorName === "NotFoundError" || errorName === "DevicesNotFoundError") {
    return "Camera nahi mila. Upload QR use karein.";
  }
  if (errorName === "NotReadableError" || errorName === "TrackStartError") {
    return "Camera kisi aur app me use ho raha hai. Use band karke Rescan karein.";
  }
  if (errorName === "SecurityError") {
    return "Live camera ke liye HTTPS ya localhost chahiye. Upload QR use karein.";
  }
  if (errorName === "OverconstrainedError") {
    return "Camera resolution match nahi hui. Rescan karein ya Upload QR use karein.";
  }
  return "Camera start nahi hua. HTTPS/permission check karke Rescan karein.";
}

export function createScanSessionGuard() {
  let locked = false;
  let lastPayload = "";
  return {
    isLocked: () => locked,
    claim(payload) {
      if (locked) return false;
      locked = true;
      lastPayload = String(payload || "");
      return true;
    },
    getLastPayload: () => lastPayload,
    reset() {
      locked = false;
      lastPayload = "";
    }
  };
}

export function parseUpiQr(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const value = String(raw).trim();
  if (!value) return null;
  let uriValue = value;
  if (/^intent:\/\//i.test(value)) {
    try {
      const fallback = value.match(/S\.browser_fallback_url=([^;]+)/i)?.[1];
      if (fallback) uriValue = decodeURIComponent(fallback);
      else uriValue = value.slice("intent://".length).split(/#Intent;/i)[0].replace(/^/, "upi://");
    }
    catch { uriValue = value; }
  }

  if (/^upi:\/\/pay\?/i.test(uriValue)) {
    let params;
    try {
      const query = new URL(uriValue).searchParams;
      params = new URLSearchParams([...query.entries()].map(([key, val]) => [key.toLowerCase(), val]));
    } catch { return null; }
    const vpa = (params.get("pa") || "").trim();
    if (vpa && !validVpa(vpa)) return null;
    const currency = (params.get("cu") || "INR").toUpperCase();
    if (currency !== "INR") return null;
    const amountText = params.get("am") || "";
    if (amountText && !/^\d+(?:\.\d{1,2})?$/.test(amountText)) return null;
    const amount = amountText ? Number(amountText) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000)) return null;
    const explicitPhone = extractExplicitPhone(params.get("phone") || params.get("mobile") || params.get("mb"));
    return {
      name: recipientName(params.get("pn")),
      payeeNameProvided: Boolean((params.get("pn") || "").trim()),
      detail: vpa,
      ...(explicitPhone ? { phone: explicitPhone } : {}),
      amount,
      currency,
      note: (params.get("tn") || "").trim().slice(0, 120),
      transactionRef: (params.get("tr") || params.get("tid") || "").trim().slice(0, 80),
      transactionId: (params.get("tid") || "").trim().slice(0, 80),
      merchantCode: (params.get("mc") || "").trim().slice(0, 20),
      merchantId: (params.get("mid") || "").trim().slice(0, 80),
      qrParams: Object.fromEntries(params.entries()),
      raw: value,
      source: "qr",
      verified: false
    };
  }

  const emv = parseTlv(value);
  if (emv && emv["00"] === "01" && emv["63"] && /^\d{4}[0-9a-f]{4}$/i.test(value.slice(-8))) {
    const crcStart = value.lastIndexOf("6304");
    if (crcStart === value.length - 8 && crc16Ccitt(value.slice(0, crcStart + 4)) === emv["63"].toUpperCase()) {
      let vpa = "";
      let merchantAccountGuid = "";
      for (let tag = 26; tag <= 51 && !vpa; tag += 1) {
        const account = emv[String(tag).padStart(2, "0")];
        if (!account) continue;
        const accountFields = parseTlv(account);
        if (!accountFields) continue;
        const candidate = accountFields["01"] || accountFields["02"] || "";
        if (validVpa(candidate)) {
          vpa = candidate;
          merchantAccountGuid = accountFields["00"] || "";
        }
      }
      if (vpa && (!emv["53"] || emv["53"] === "356") && (!emv["58"] || emv["58"].toUpperCase() === "IN")) {
        const amountText = emv["54"] || "";
        if (amountText && !/^\d+(?:\.\d{1,2})?$/.test(amountText)) return null;
        const amount = amountText ? Number(amountText) : null;
        if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000)) return null;
        const additional = parseTlv(emv["62"] || "") || {};
        const explicitPhone = extractExplicitPhone(additional["02"]);
        return {
          name: recipientName(emv["59"]),
          payeeNameProvided: Boolean((emv["59"] || "").trim()),
          detail: vpa,
          ...(explicitPhone ? { phone: explicitPhone } : {}),
          amount,
          currency: "INR",
          note: (additional["08"] || "").trim().slice(0, 120),
          transactionRef: (additional["05"] || additional["01"] || "").trim().slice(0, 80),
          transactionId: (additional["07"] || "").trim().slice(0, 80),
          merchantCode: (emv["52"] || "").trim().slice(0, 20),
          paymentNetwork: merchantAccountGuid.slice(0, 80),
          qrParams: { ...emv, additionalData: additional },
          raw: value,
          source: "qr",
          verified: false
        };
      }
    }
  }

  return null;
}

function scanCanvas(canvas, context, source, width, height, maxDimension = 1600, rotation = 0, contrast = 1, threshold = null) {
  if (!width || !height) return null;
  const scale = Math.min(width * height < 500_000 ? 1.5 : 1, maxDimension / Math.max(width, height));
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));
  const sideways = rotation % 180 !== 0;
  canvas.width = sideways ? drawHeight : drawWidth;
  canvas.height = sideways ? drawWidth : drawHeight;
  context.save();
  if (contrast > 1) context.filter = `grayscale(1) contrast(${contrast})`;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((rotation * Math.PI) / 180);
  context.drawImage(source, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  context.restore();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  if (Number.isFinite(threshold)) {
    const data = pixels.data;
    for (let index = 0; index < data.length; index += 4) {
      const gray = (data[index] * 299 + data[index + 1] * 587 + data[index + 2] * 114) / 1000;
      const value = gray < threshold ? 0 : 255;
      data[index] = value;
      data[index + 1] = value;
      data[index + 2] = value;
    }
  }
  return jsQR(pixels.data, canvas.width, canvas.height, { inversionAttempts: "attemptBoth" });
}

async function scanWithZxing(canvas) {
  try {
    const [{ BrowserQRCodeReader }, { DecodeHintType }] = await Promise.all([
      import("@zxing/browser"),
      import("@zxing/library")
    ]);
    const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);
    const result = new BrowserQRCodeReader(hints).decodeFromCanvas(canvas);
    return result?.getText?.() || "";
  } catch {
    return "";
  }
}

export default function useQrScanner(active, onScanned) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const callbackRef = useRef(onScanned);
  const frameRef = useRef(0);
  const scanGuardRef = useRef(null);
  if (!scanGuardRef.current) scanGuardRef.current = createScanSessionGuard();
  const lastRejectedRef = useRef("");
  const fileScanSelectedRef = useRef(false);
  const [status, setStatus] = useState("Camera start ho raha hai…");
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [cameraId, setCameraId] = useState("");
  const [cameraVersion, setCameraVersion] = useState(0);

  useEffect(() => { callbackRef.current = onScanned; }, [onScanned]);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    let detector = null;
    let lastScanAt = 0;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    scanGuardRef.current.reset();
    lastRejectedRef.current = "";
    fileScanSelectedRef.current = false;
    setStatus("Camera permission allow karein…");
    setTorchOn(false);
    setTorchAvailable(false);

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus(window.isSecureContext
          ? "Is browser me camera API nahi hai. Upload QR use karein."
          : "Live camera ke liye HTTPS ya localhost chahiye. Upload QR use karein.");
        return;
      }

      try {
        try {
          if ("BarcodeDetector" in window) {
            const supported = await window.BarcodeDetector.getSupportedFormats?.();
            if (!supported || supported.includes("qr_code")) detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          }
        } catch { detector = null; }
        const videoConstraints = cameraId
          ? { deviceId: { exact: cameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } };
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
        } catch (constraintError) {
          if (constraintError?.name === "OverconstrainedError") {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: facingMode } },
              audio: false
            });
          } else {
            throw constraintError;
          }
        }
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();
        const track = stream.getVideoTracks()[0];
        const capabilities = track?.getCapabilities?.() || {};
        setTorchAvailable(Boolean(capabilities.torch));
        try { await track?.applyConstraints?.({ advanced: [{ focusMode: "continuous" }] }); } catch { /* optional camera capability */ }
        setStatus("QR code ko frame ke andar lao.");

        const tick = async () => {
          if (cancelled || scanGuardRef.current.isLocked()) return;
          if (!video.videoWidth) {
            if (!cancelled) frameRef.current = requestAnimationFrame(tick);
            return;
          }
          if (performance.now() - lastScanAt < 220) {
            frameRef.current = requestAnimationFrame(tick);
            return;
          }
          lastScanAt = performance.now();
          try {
            let raw = "";
            if (detector) {
              const codes = await detector.detect(video);
              raw = codes[0]?.rawValue || "";
            }
            if (!raw && context) {
              const code = scanCanvas(canvas, context, video, video.videoWidth, video.videoHeight);
              raw = code?.data || "";
            }
            if (raw && !scanGuardRef.current.isLocked()) {
              const parsed = parseUpiQr(raw);
              if (parsed && scanGuardRef.current.claim(raw)) {
                lastRejectedRef.current = "";
                stream.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
                video.srcObject = null;
                setStatus("UPI QR scan hua · recipient verify nahi hua.");
                callbackRef.current(parsed);
              } else if (!parsed && raw !== lastRejectedRef.current) {
                lastRejectedRef.current = raw;
                setStatus("Yeh supported UPI QR nahi hai. Doosra QR scan karein.");
              }
            }
          } catch {
            setStatus("QR read nahi hua. Camera stable rakhein ya Upload QR try karein.");
          }
          if (!cancelled) frameRef.current = requestAnimationFrame(tick);
        };
        frameRef.current = requestAnimationFrame(tick);
      } catch (error) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (video) video.srcObject = null;
        if (!fileScanSelectedRef.current) {
          setStatus(getCameraErrorStatus(error?.name || ""));
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (video) video.srcObject = null;
      setTorchOn(false);
    };
  }, [active, cameraId, cameraVersion, facingMode]);

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchAvailable) {
      setStatus("Is camera me torch supported nahi hai.");
      return;
    }
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      setStatus("Torch switch nahi hua.");
    }
  }, [torchAvailable, torchOn]);

  const switchCamera = useCallback(async () => {
    try {
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
      const currentId = streamRef.current?.getVideoTracks()[0]?.getSettings?.().deviceId || cameraId;
      if (cameras.length < 2) {
        setStatus("Is device me alternate camera nahi mila.");
        return;
      }
      const nextMode = facingMode === "environment" ? "user" : "environment";
      const pattern = nextMode === "environment" ? /(back|rear|environment)/i : /(front|user|facetime)/i;
      const target = cameras.find((device) => device.deviceId !== currentId && pattern.test(device.label || ""))
        || cameras.find((device) => device.deviceId !== currentId);
      if (!target) {
        setStatus("Alternate camera available nahi hai.");
        return;
      }
      setStatus("Camera switch ho raha hai…");
      setFacingMode(nextMode);
      setCameraId(target.deviceId);
      scanGuardRef.current.reset();
      setCameraVersion((version) => version + 1);
    } catch {
      setStatus("Camera list read nahi ho saki.");
    }
  }, [cameraId, facingMode]);

  const rescan = useCallback(() => {
    scanGuardRef.current.reset();
    lastRejectedRef.current = "";
    setStatus("QR code ko frame ke andar lao.");
    setCameraVersion((version) => version + 1);
  }, []);

  const showHelp = useCallback(() => {
    setStatus("QR ko purple frame ke andar rakhein. Gallery se QR image bhi choose kar sakte hain.");
  }, []);

  const captureNow = useCallback(() => {
    if (scanGuardRef.current.isLocked()) {
      setStatus("QR pehle hi scan ho chuka hai. Naya QR scan karne ke liye Rescan chunein.");
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video?.videoWidth || !canvas) {
      setStatus("Camera frame abhi ready nahi hai.");
      return;
    }
    try {
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const code = scanCanvas(canvas, context, video, video.videoWidth, video.videoHeight);
      const parsed = code ? parseUpiQr(code.data) : null;
      if (parsed && scanGuardRef.current.claim(code.data)) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (video) video.srcObject = null;
        callbackRef.current(parsed);
        setStatus("UPI QR scan hua · recipient verify nahi hua.");
      } else {
        setStatus("Frame me valid UPI QR nahi mila.");
      }
    } catch {
      setStatus("Camera frame read nahi ho saka.");
    }
  }, []);

  const scanFile = useCallback(async (file) => {
    if (!file) return null;
    fileScanSelectedRef.current = true;
    if (scanGuardRef.current.isLocked()) {
      setStatus("QR pehle hi scan ho chuka hai. Naya QR scan karne ke liye Rescan chunein.");
      return null;
    }
    const hasImageExtension = /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name || "");
    const isImageFile = file.type ? file.type.startsWith("image/") : hasImageExtension;
    if (!isImageFile || file.size > 20 * 1024 * 1024) {
      setStatus("QR image 20 MB se chhoti honi chahiye. Doosri image chunein.");
      return null;
    }
    setStatus("QR image scan ho rahi hai…");
    let imageSource;
    let bitmap;
    let objectUrl = "";
    try {
      if (typeof createImageBitmap === "function") {
        try { bitmap = await createImageBitmap(file); } catch { bitmap = null; }
      }
      if (bitmap) {
        imageSource = bitmap;
      } else {
        objectUrl = URL.createObjectURL(file);
        imageSource = await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Image decode failed"));
          image.src = objectUrl;
        });
      }
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d", { willReadFrequently: true });
      if (!canvas || !context) return null;
      const width = imageSource.width || imageSource.naturalWidth;
      const height = imageSource.height || imageSource.naturalHeight;
      if (!width || !height || width * height > 25_000_000) {
        setStatus("Image dimensions supported limit se zyada hain. Chhoti QR image try karein.");
        return null;
      }
      let code = scanCanvas(canvas, context, imageSource, width, height, 1920);
      let raw = code?.data || "";
      if (!raw) raw = await scanWithZxing(canvas);
      if (!raw) {
        const retryPasses = [
          ...[90, 180, 270].map((rotation) => [rotation, 1]),
          ...[1.35, 1.8, 2.4].flatMap((contrast) => [0, 90, 180, 270].map((rotation) => [rotation, contrast])),
          ...[120, 160, 200].flatMap((threshold) => [0, 90, 180, 270].map((rotation) => [rotation, 1, threshold]))
        ];
        for (const [rotation, contrast, threshold = null] of retryPasses) {
          code = scanCanvas(canvas, context, imageSource, width, height, 1920, rotation, contrast, threshold);
          raw = code?.data || await scanWithZxing(canvas);
          if (raw) break;
        }
      }
      const parsed = raw ? parseUpiQr(raw) : null;
      if (parsed && scanGuardRef.current.claim(raw)) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
      }
      setStatus(parsed
        ? "Image se UPI QR scan hua · recipient verify nahi hua."
        : raw
          ? "Image me QR mila, lekin yeh valid UPI payment QR nahi hai."
          : "Image se QR read nahi hua. Saaf, seedhi QR image try karein.");
      return parsed;
    } catch {
      setStatus("Image read nahi ho saki. Doosri image try karein.");
      return null;
    } finally {
      bitmap?.close?.();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }, []);

  return {
    videoRef,
    canvasRef,
    status,
    torchOn,
    torchAvailable,
    toggleTorch,
    switchCamera,
    rescan,
    showHelp,
    captureNow,
    scanFile
  };
}
