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
  for (let i = 0; i + 4 <= text.length;) {
    const id = text.slice(i, i + 2);
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(text.slice(i + 2, i + 4))) break;
    const length = Number(text.slice(i + 2, i + 4));
    const start = i + 4;
    const end = start + length;
    if (end > text.length) break;
    result[id] = text.slice(start, end);
    i = end;
  }
  return result;
}

function validVpa(vpa) {
  return /^[a-z0-9._-]{2,}@[a-z0-9.-]{2,}$/i.test(vpa || "");
}

export function parseUpiQr(raw) {
  const value = String(raw || "").trim();
  let uriValue = value;
  if (value.startsWith("intent://")) {
    try {
      const fallback = value.match(/S\.browser_fallback_url=([^;]+)/i)?.[1];
      if (fallback) uriValue = decodeURIComponent(fallback);
      else uriValue = value.slice("intent://".length).split(/#Intent;/i)[0].replace(/^/, "upi://");
    }
    catch { uriValue = value; }
  }

  if (/^upi:\/\/pay\?/i.test(uriValue)) {
    const params = new URLSearchParams(uriValue.slice(uriValue.indexOf("?") + 1));
    const vpa = params.get("pa") || "";
    if (!validVpa(vpa)) return null;
    const amount = Number(params.get("am"));
    return {
      name: (params.get("pn") || "").trim().slice(0, 120),
      detail: vpa,
      amount: Number.isFinite(amount) && amount > 0 ? amount : null,
      raw: value,
      source: "qr",
      verified: false
    };
  }

  const emv = parseTlv(value);
  if (emv["00"] === "01" && emv["63"]) {
    const crcStart = value.lastIndexOf("6304");
    if (crcStart >= 0 && crc16Ccitt(value.slice(0, crcStart + 4)) === emv["63"].toUpperCase()) {
      let vpa = "";
      for (let tag = 26; tag <= 51 && !vpa; tag += 1) {
        const account = parseTlv(emv[String(tag).padStart(2, "0")] || "");
        const candidate = account["01"] || account["02"] || "";
        if (validVpa(candidate)) vpa = candidate;
      }
      if (vpa) {
        const amount = Number(emv["54"]);
        return {
          name: (emv["59"] || "").trim().slice(0, 120),
          detail: vpa,
          amount: Number.isFinite(amount) && amount > 0 ? amount : null,
          raw: value,
          source: "qr",
          verified: false
        };
      }
    }
  }

  const directVpa = value.match(/[a-z0-9._-]{2,}@[a-z0-9.-]{2,}/i)?.[0];
  if (validVpa(directVpa)) {
    return { name: "", detail: directVpa, amount: null, raw: value, source: "qr", verified: false };
  }
  return null;
}

function scanCanvas(canvas, context, source, width, height) {
  if (!width || !height) return null;
  const max = 960;
  const scale = Math.min(1, max / Math.max(width, height));
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));
  canvas.width = drawWidth;
  canvas.height = drawHeight;
  context.drawImage(source, 0, 0, drawWidth, drawHeight);
  const pixels = context.getImageData(0, 0, drawWidth, drawHeight);
  return jsQR(pixels.data, drawWidth, drawHeight, { inversionAttempts: "attemptBoth" });
}

export default function useQrScanner(active, onScanned) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const callbackRef = useRef(onScanned);
  const frameRef = useRef(0);
  const alreadyScannedRef = useRef(false);
  const lastRejectedRef = useRef("");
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
    alreadyScannedRef.current = false;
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
        const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });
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
          if (cancelled || !video.videoWidth) {
            if (!cancelled) frameRef.current = requestAnimationFrame(tick);
            return;
          }
          if (performance.now() - lastScanAt < 150) {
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
            if (raw && !alreadyScannedRef.current) {
              const parsed = parseUpiQr(raw);
              if (parsed) {
                alreadyScannedRef.current = true;
                lastRejectedRef.current = "";
                setStatus("UPI QR scan hua · recipient verify nahi hua.");
                callbackRef.current(parsed);
              } else if (raw !== lastRejectedRef.current) {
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
        const name = error?.name || "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setStatus("Camera permission denied. Browser settings me allow karein ya Upload QR use karein.");
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setStatus("Camera nahi mila. Upload QR use karein.");
        } else if (name === "NotReadableError" || name === "TrackStartError") {
          setStatus("Camera kisi aur app me use ho raha hai. Use band karke Rescan karein.");
        } else {
          setStatus("Camera start nahi hua. HTTPS/permission check karke Rescan karein.");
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
      alreadyScannedRef.current = false;
      setCameraVersion((version) => version + 1);
    } catch {
      setStatus("Camera list read nahi ho saki.");
    }
  }, [cameraId, facingMode]);

  const rescan = useCallback(() => {
    alreadyScannedRef.current = false;
    lastRejectedRef.current = "";
    setStatus("QR code ko frame ke andar lao.");
    setCameraVersion((version) => version + 1);
  }, []);

  const showHelp = useCallback(() => {
    setStatus("QR ko purple frame ke andar rakhein. Gallery se QR image bhi choose kar sakte hain.");
  }, []);

  const captureNow = useCallback(() => {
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
      if (parsed) {
        alreadyScannedRef.current = true;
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
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const result = scanCanvas(canvas, context, imageSource, imageSource.width || imageSource.naturalWidth, imageSource.height || imageSource.naturalHeight);
      const parsed = result ? parseUpiQr(result.data) : null;
      setStatus(parsed ? "Image se UPI QR scan hua · recipient verify nahi hua." : "Image me valid UPI QR nahi mila.");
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
