const DEFAULT_ALERTS = [
  "UPI Lite activated successfully",
  "Electricity bill due tomorrow",
  "Cashback ₹20 credited in rewards"
];

const DEFAULT_HISTORY = [
  { party: "Milk Shop", amount: 90, type: "Paid", time: "Today 08:10 PM", ref: "TXN928301" },
  { party: "Aman", amount: 350, type: "Received", time: "Today 03:20 PM", ref: "TXN928278" },
  { party: "Phone Recharge", amount: 249, type: "Paid", time: "Yesterday", ref: "TXN928244" }
];

const STORAGE_KEY = "pay_demo_state_v1";

const state = {
  referral: 200,
  savingsOn: false,
  alerts: [...DEFAULT_ALERTS],
  history: [...DEFAULT_HISTORY],
  pendingPayment: null,
  lastScanned: null,
  currentPayeeDetail: "",
  paymentInProgress: false,
  paymentTimer: null,
  installPromptEvent: null,
  attachmentObjectUrl: null,
  heroRotatorTimer: null,
  heroSlideIndex: 0,
  backendMode: "local"
};

const els = {
  toast: document.getElementById("toast"),
  statusTime: document.getElementById("statusTime"),
  batteryFill: document.getElementById("batteryFill"),
  batteryPercent: document.getElementById("batteryPercent"),
  payScreen: document.getElementById("payScreen"),
  payeeName: document.getElementById("payeeName"),
  payeeBanking: document.getElementById("payeeBanking"),
  payAvatar: document.getElementById("payAvatar"),
  payAmountInput: document.getElementById("payAmountInput"),
  payMessageInput: document.getElementById("payMessageInput"),
  proceedPayBtn: document.getElementById("proceedPayBtn"),
  searchPanel: document.getElementById("searchPanel"),
  alertsPanel: document.getElementById("alertsPanel"),
  historyPanel: document.getElementById("historyPanel"),
  searchInput: document.getElementById("searchInput"),
  searchResults: document.getElementById("searchResults"),
  alertsList: document.getElementById("alertsList"),
  historyList: document.getElementById("historyList"),
  fullHistoryList: document.getElementById("fullHistoryList"),
  scannerScreen: document.getElementById("scannerScreen"),
  scannerVideo: document.getElementById("scannerVideo"),
  scannerStatus: document.getElementById("scannerStatus"),
  cameraFallback: document.getElementById("cameraFallback"),
  scannedName: document.getElementById("scannedName"),
  scannedRaw: document.getElementById("scannedRaw"),
  scanImageInput: document.getElementById("scanImageInput"),
  torchBtn: document.getElementById("torchBtn"),
  demoConfirmScreen: document.getElementById("demoConfirmScreen"),
  demoCodeInput: document.getElementById("demoCodeInput"),
  paymentLoading: document.getElementById("paymentLoading"),
  successScreen: document.getElementById("successScreen"),
  successDate: document.getElementById("successDate"),
  successName: document.getElementById("successName"),
  successPhone: document.getElementById("successPhone"),
  successRef: document.getElementById("successRef"),
  successAmount: document.getElementById("successAmount"),
  installBtn: document.getElementById("installBtn"),
  heroRotator: document.getElementById("heroRotator"),
  heroRotatorDots: document.getElementById("heroRotatorDots"),
  successAttachmentInput: document.getElementById("successAttachmentInput"),
  attachmentPreviewWrap: document.getElementById("attachmentPreviewWrap"),
  attachmentPreview: document.getElementById("attachmentPreview")
};

const panelMap = {
  search: "searchPanel",
  alerts: "alertsPanel",
  history: "historyPanel"
};

const searchableServices = [
  "To Mobile Number",
  "To Bank & Self A/c",
  "Receive Money",
  "Check Balance",
  "Mobile Recharge",
  "Credit Card Bill",
  "Electricity Bill",
  "Loan Repayment",
  "Personal Loan",
  "Mutual Funds Loan",
  "Gold Loan",
  "Credit Score",
  "Buy Gold",
  "Buy 999 Silver",
  "Bike Insurance",
  "Car Insurance",
  "Health Insurance",
  "Life Insurance"
];

const scannerState = {
  stream: null,
  detector: null,
  rafId: 0,
  running: false,
  lastRaw: "",
  frameCanvas: null,
  frameCtx: null,
  torchOn: false,
  lastScanAt: 0
};

function readNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const successAudioState = {
  context: null,
  unlockPromise: null,
  buffer: null,
  bufferPromise: null,
  playedReferences: new Set(),
  pendingReferences: new Set()
};

function loadSuccessAudio() {
  if (successAudioState.buffer) return Promise.resolve(successAudioState.buffer);
  if (successAudioState.bufferPromise) return successAudioState.bufferPromise;
  if (!successAudioState.context) return Promise.resolve(null);

  successAudioState.bufferPromise = fetch("./sounds/payment-success.mp3", { cache: "force-cache" })
    .then((response) => {
      if (!response.ok) throw new Error(`Success audio request failed (${response.status})`);
      return response.arrayBuffer();
    })
    .then((audioData) => new Promise((resolve, reject) => {
      let settled = false;
      const succeed = (buffer) => {
        if (settled) return;
        settled = true;
        resolve(buffer);
      };
      const fail = (error) => {
        if (settled) return;
        settled = true;
        reject(error);
      };

      try {
        const decoded = successAudioState.context.decodeAudioData(audioData.slice(0), succeed, fail);
        if (decoded && typeof decoded.then === "function") decoded.then(succeed, fail);
      } catch (error) {
        fail(error);
      }
    }))
    .then((buffer) => {
      successAudioState.buffer = buffer;
      return buffer;
    })
    .catch((error) => {
      successAudioState.bufferPromise = null;
      console.warn("Could not load payment success audio", error);
      return null;
    });

  return successAudioState.bufferPromise;
}

function unlockSuccessAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    console.warn("Success audio is unavailable in this browser");
    return Promise.resolve(false);
  }

  try {
    if (!successAudioState.context) {
      successAudioState.context = new AudioContextClass();
    }

    const context = successAudioState.context;
    if (!successAudioState.buffer && !successAudioState.bufferPromise) {
      void loadSuccessAudio();
    }
    if (context.state === "running") {
      return Promise.resolve(true);
    }

    // Resume and start a silent buffer during a user gesture to unlock iOS Safari audio.
    const silent = context.createBufferSource();
    silent.buffer = context.createBuffer(1, 1, context.sampleRate);
    silent.connect(context.destination);
    silent.start(0);

    successAudioState.unlockPromise = Promise.resolve(context.resume())
      .then(() => context.state === "running")
      .catch((error) => {
        console.warn("Could not unlock payment success audio", error);
        return false;
      });
    return successAudioState.unlockPromise;
  } catch (error) {
    console.warn("Could not initialize payment success audio", error);
    return Promise.resolve(false);
  }
}

function initSuccessAudioUnlock() {
  ["pointerdown", "touchend", "keydown"].forEach((eventName) => {
    document.addEventListener(eventName, unlockSuccessAudio, {
      capture: true,
      passive: true,
      once: true
    });
  });
}

async function playSuccessSound(transactionReference) {
  const reference = String(transactionReference || "").trim();
  if (!reference || successAudioState.playedReferences.has(reference) || successAudioState.pendingReferences.has(reference)) {
    return false;
  }

  successAudioState.pendingReferences.add(reference);
  try {
    const [audioReady, buffer] = await Promise.all([
      successAudioState.unlockPromise || unlockSuccessAudio(),
      successAudioState.bufferPromise || loadSuccessAudio()
    ]);
    const context = successAudioState.context;
    if (!audioReady || !context || context.state !== "running" || !buffer) {
      console.warn("Payment was confirmed, but success audio could not be played");
      return false;
    }

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(context.currentTime + 0.02);

    successAudioState.playedReferences.add(reference);
    if (successAudioState.playedReferences.size > 100) {
      const oldestReference = successAudioState.playedReferences.values().next().value;
      successAudioState.playedReferences.delete(oldestReference);
    }
    return true;
  } catch (error) {
    console.warn("Could not play payment success sound", error);
    return false;
  } finally {
    successAudioState.pendingReferences.delete(reference);
  }
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch (_error) {
    payload = null;
  }
  if (!response.ok) {
    const message = payload && payload.message ? payload.message : "Request failed";
    throw new Error(message);
  }
  return payload || {};
}

function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;

    state.referral = readNumber(parsed.referral, state.referral);
    state.savingsOn = Boolean(parsed.savingsOn);

    if (Array.isArray(parsed.alerts)) {
      state.alerts = parsed.alerts
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .slice(0, 40);
      if (!state.alerts.length) state.alerts = [...DEFAULT_ALERTS];
    }

    if (Array.isArray(parsed.history)) {
      state.history = parsed.history
        .map((entry) => ({
          party: String(entry.party || "").trim() || "Unknown",
          amount: Math.max(0, readNumber(entry.amount, 0)),
          type: entry.type === "Received" ? "Received" : "Paid",
          time: String(entry.time || "").trim() || "Just now",
          ref: String(entry.ref || "").trim() || createRef(),
          fullDate: entry.fullDate ? String(entry.fullDate) : undefined,
          detail: entry.detail ? String(entry.detail) : ""
        }))
        .slice(0, 80);
      if (!state.history.length) state.history = [...DEFAULT_HISTORY];
    }
  } catch (_error) {
    // keep defaults
  }
}

function persistAppState() {
  try {
    const payload = {
      referral: state.referral,
      savingsOn: state.savingsOn,
      alerts: state.alerts.slice(0, 40),
      history: state.history.slice(0, 80).map((entry) => ({
        party: entry.party,
        amount: entry.amount,
        type: entry.type,
        time: entry.time,
        ref: entry.ref,
        fullDate: entry.fullDate || "",
        detail: entry.detail || ""
      }))
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (_error) {
    // storage unavailable
  }
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 1800);
}

function updateViewportUnit() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty("--app-vh", `${vh}px`);
}

function initViewportSupport() {
  updateViewportUnit();
  window.addEventListener("resize", updateViewportUnit, { passive: true });
  window.addEventListener("orientationchange", () => {
    setTimeout(updateViewportUnit, 180);
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateViewportUnit();
  });
}

function initPwa() {
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {
      // silent fallback
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPromptEvent = event;
    if (els.installBtn) {
      els.installBtn.classList.remove("hidden");
    }
  });

  window.addEventListener("appinstalled", () => {
    state.installPromptEvent = null;
    if (els.installBtn) {
      els.installBtn.classList.add("hidden");
    }
    showToast("App installed");
  });
}

function setHeroSlide(index) {
  if (!els.heroRotator) return;
  const slides = els.heroRotator.querySelectorAll(".rotator-slide");
  const dots = els.heroRotatorDots ? els.heroRotatorDots.querySelectorAll(".dot") : [];
  if (!slides.length) return;
  slides.forEach((slide, i) => {
    slide.classList.toggle("active", i === index);
  });
  dots.forEach((dot, i) => {
    dot.classList.toggle("active", i === index);
  });
  state.heroSlideIndex = index;
}

function initHeroRotator() {
  if (!els.heroRotator) return;
  const slides = els.heroRotator.querySelectorAll(".rotator-slide");
  if (!slides.length) return;
  setHeroSlide(0);
  if (state.heroRotatorTimer) {
    clearInterval(state.heroRotatorTimer);
    state.heroRotatorTimer = null;
  }
  // Auto rotation handled by CSS animation for smoother visual transitions.
}

function setActiveNav(tab) {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === tab);
  });
}

function closePanels() {
  [els.searchPanel, els.alertsPanel, els.historyPanel].forEach((panel) => {
    panel.classList.add("hidden");
    panel.setAttribute("aria-hidden", "true");
  });
}

function openPanel(id) {
  closePanels();
  closeScanner();
  closePay();
  closeDemoConfirm();
  if (!id) {
    setActiveNav("home");
    return;
  }
  const target = document.getElementById(id);
  if (!target) return;
  target.classList.remove("hidden");
  target.setAttribute("aria-hidden", "false");
  const active = Object.entries(panelMap).find((entry) => entry[1] === id);
  if (active) setActiveNav(active[0]);
}

function setProceedEnabled() {
  const amount = Number(els.payAmountInput.value);
  els.proceedPayBtn.disabled = !(Number.isFinite(amount) && amount > 0);
}

function openPay(title, placeholder, prefillName = "", prefillAmount = null, prefillDetail = "") {
  closePanels();
  closeScanner();
  closeDemoConfirm();
  closeSuccess();
  const cleanName = (prefillName || placeholder || "Scanned Merchant").trim();
  const avatar = cleanName.charAt(0).toUpperCase() || "U";
  const bankingLine = `Banking name: ${cleanName}`;
  state.currentPayeeDetail = prefillDetail || "";

  els.payeeName.textContent = cleanName;
  els.payeeBanking.textContent = bankingLine;
  els.payAvatar.textContent = avatar;
  els.payMessageInput.value = "";

  if (Number.isFinite(prefillAmount) && prefillAmount > 0) {
    els.payAmountInput.value = String(prefillAmount);
  } else {
    els.payAmountInput.value = "";
  }
  setProceedEnabled();
  els.payScreen.classList.remove("hidden");
  els.payScreen.setAttribute("aria-hidden", "false");
  setTimeout(() => els.payAmountInput.focus(), 20);
}

function closePay() {
  els.payScreen.classList.add("hidden");
  els.payScreen.setAttribute("aria-hidden", "true");
  els.payAmountInput.value = "";
  els.payMessageInput.value = "";
  els.proceedPayBtn.disabled = true;
}

function openDemoConfirm() {
  els.demoConfirmScreen.classList.remove("hidden");
  els.demoConfirmScreen.setAttribute("aria-hidden", "false");
  els.demoCodeInput.value = "";
  setTimeout(() => els.demoCodeInput.focus(), 20);
}

function closeDemoConfirm() {
  els.demoConfirmScreen.classList.add("hidden");
  els.demoConfirmScreen.setAttribute("aria-hidden", "true");
  els.demoCodeInput.value = "";
}

function showLoading() {
  els.paymentLoading.classList.remove("hidden");
  els.paymentLoading.setAttribute("aria-hidden", "false");
}

function hideLoading() {
  els.paymentLoading.classList.add("hidden");
  els.paymentLoading.setAttribute("aria-hidden", "true");
}

function showSuccess(payment) {
  els.successName.textContent = payment.party;
  els.successRef.textContent = `Ref ${payment.ref}`;
  els.successAmount.textContent = String(payment.amount);
  els.successDate.textContent = payment.fullDate;
  if (els.successPhone) {
    els.successPhone.textContent = formatSuccessDetail(payment.detail);
  }
  els.successScreen.classList.remove("hidden");
  els.successScreen.setAttribute("aria-hidden", "false");
}

function closeSuccess() {
  els.successScreen.classList.add("hidden");
  els.successScreen.setAttribute("aria-hidden", "true");
}

function formatSuccessDate(date) {
  const day = date.toLocaleString("en-IN", { day: "2-digit" });
  const month = date.toLocaleString("en-IN", { month: "long" });
  const year = date.toLocaleString("en-IN", { year: "numeric" });
  const time = date.toLocaleString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
  return `${day} ${month} ${year} at ${time}`.replace(/\b(am|pm)\b/i, (period) => period.toUpperCase());
}

function createRef() {
  return `TXN${Date.now().toString().slice(-7)}`;
}

function triggerSuccessHaptic() {
  if ("vibrate" in navigator) {
    navigator.vibrate([60, 40, 90]);
  }
}

function pushPayment(party, amount, detail = "") {
  const now = new Date();
  const ref = createRef();
  const time = now.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
  const payment = {
    party,
    amount,
    type: "Paid",
    time,
    ref,
    fullDate: formatSuccessDate(now),
    detail: detail || ""
  };

  state.history.unshift(payment);
  state.history = state.history.slice(0, 80);
  state.alerts.unshift(`₹${amount} paid to ${party}. Ref ${ref}`);
  state.alerts = state.alerts.slice(0, 40);
  renderHistory();
  renderAlerts();
  persistAppState();
  return payment;
}

function getLatestPayment() {
  return state.history.find((entry) => entry.type === "Paid") || state.history[0] || null;
}

function createReceiptText(payment) {
  const when = payment.fullDate || payment.time || "Just now";
  return [
    "DEMO Payment Receipt",
    `To: ${payment.party}`,
    `Amount: ₹${payment.amount}`,
    "Status: DEMO — no real money transferred",
    `Reference: ${payment.ref}`,
    `Date: ${when}`
  ].join("\n");
}

function showPaymentDetailsToast(payment) {
  const when = payment.fullDate || payment.time || "Just now";
  showToast(`DEMO • ₹${payment.amount} • ${payment.party} • ${payment.ref} • ${when}`);
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

async function shareLatestReceipt() {
  const payment = getLatestPayment();
  if (!payment) {
    showToast("No payment to share");
    return;
  }
  const text = createReceiptText(payment);
  const shareData = {
    title: "Payment Receipt",
    text
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      showToast("Receipt shared");
      return;
    } catch (_error) {
      // fallback below
    }
  }

  try {
    const copied = await copyText(text);
    showToast(copied ? "Receipt copied" : "Share not supported");
  } catch (_error) {
    showToast("Share not supported");
  }
}

function startPaymentFlow(party, amount) {
  if (state.paymentInProgress) return;
  state.pendingPayment = {
    party,
    amount,
    message: els.payMessageInput.value.trim(),
    detail: state.currentPayeeDetail || ""
  };
  closePay();
  openDemoConfirm();
}

async function tryBackendPayment(payment) {
  const payload = await postJson("/api/payment/pay", {
    party: payment.party,
    amount: payment.amount,
    detail: payment.detail || "",
    message: payment.message || ""
  });

  const reference = String(payload.reference || "").trim();
  if (payload.success !== true || payload.mode !== "mock" || !reference) {
    throw new Error("The demo payment service did not confirm this transaction");
  }

  state.backendMode = payload.mode;
  return {
    reference,
    timestamp: payload.timestamp || null
  };
}

async function completeDemoPayment() {
  if (!state.pendingPayment || state.paymentInProgress) return;
  state.paymentInProgress = true;
  const paymentContext = { ...state.pendingPayment };

  closeDemoConfirm();
  showLoading();
  const startedAt = performance.now();

  try {
    const serverData = await tryBackendPayment(paymentContext);

    const elapsed = performance.now() - startedAt;
    if (elapsed < 1400) {
      await sleep(1400 - elapsed);
    }

    hideLoading();
    const payment = pushPayment(
      paymentContext.party,
      paymentContext.amount,
      paymentContext.detail || ""
    );

    if (serverData && serverData.reference) {
      payment.ref = serverData.reference;
      const first = state.history[0];
      if (first) {
        first.ref = serverData.reference;
        persistAppState();
      }
    }

    showSuccess(payment);
    void playSuccessSound(serverData.reference);
    triggerSuccessHaptic();
    resetPendingPayment(false);
  } catch (_error) {
    hideLoading();
    state.paymentInProgress = false;
    openDemoConfirm();
    showToast("Demo payment was not confirmed. Try again.");
  } finally {
    state.paymentTimer = null;
  }
}

function resetPendingPayment(clearTimer = false) {
  state.pendingPayment = null;
  state.paymentInProgress = false;
  if (clearTimer && state.paymentTimer) {
    clearTimeout(state.paymentTimer);
    state.paymentTimer = null;
  }
}

function setScannerStatus(text) {
  els.scannerStatus.textContent = text;
}

function showCameraFallback(title, detail) {
  if (!els.cameraFallback) return;
  const titleNode = els.cameraFallback.querySelector("strong");
  const detailNode = els.cameraFallback.querySelector("p");
  if (titleNode) titleNode.textContent = title || "Camera off";
  if (detailNode) detailNode.textContent = detail || "";
  els.cameraFallback.classList.remove("hidden");
}

function hideCameraFallback() {
  if (!els.cameraFallback) return;
  els.cameraFallback.classList.add("hidden");
}

function resetScannedResult() {
  els.scannedName.textContent = "-";
  els.scannedRaw.textContent = "QR scan karo, naam yahan dikhega.";
  state.lastScanned = null;
}

function parseTlvData(payload) {
  const map = {};
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const lenText = payload.slice(i + 2, i + 4);
    if (!/^\d{2}$/.test(lenText)) break;
    const len = Number(lenText);
    const start = i + 4;
    const end = start + len;
    if (end > payload.length) break;
    const value = payload.slice(start, end);
    if (!map[tag]) map[tag] = [];
    map[tag].push(value);
    i = end;
  }
  return map;
}

function decodeMaybe(value) {
  try {
    return decodeURIComponent(value);
  } catch (_error) {
    return value;
  }
}

function getReadablePayeeName(value, fallback = "UPI Merchant") {
  const raw = String(value || "").trim();
  if (!raw) return fallback;
  const normalized = raw.replace(/\s+/g, " ");
  const localPart = normalized.split("@")[0];
  const localIsNumeric = /^[0-9]{7,}$/.test(localPart);
  if (localIsNumeric) return fallback;
  return normalized;
}

function formatSuccessDetail(detail) {
  const text = String(detail || "").trim();
  if (!text) return "Recipient details unverified";
  const vpaMatch = text.match(/[a-z0-9._-]{2,}@[a-z]{2,}/i);
  if (vpaMatch) return `${vpaMatch[0]} · unverified`;
  const mobileMatch = text.match(/(?:\+?91[-\s]?)?[6-9]\d{9}/);
  if (mobileMatch) {
    const digits = mobileMatch[0].replace(/\D/g, "");
    return `+91 •••••• ${digits.slice(-4)}`;
  }
  return `${text.slice(0, 22)} · unverified`;
}

function parseFromUpiText(raw) {
  let candidate = raw;
  if (raw.startsWith("intent://")) {
    const fallback = raw.match(/S\.browser_fallback_url=([^;]+)/i);
    if (fallback && fallback[1]) {
      candidate = decodeMaybe(fallback[1]);
    }
  }

  if (!candidate.includes("upi://pay")) {
    return null;
  }

  const query = candidate.split("?")[1] || "";
  const params = new URLSearchParams(query);
  const pn = decodeMaybe(params.get("pn") || "").trim();
  const pa = decodeMaybe(params.get("pa") || "").trim();
  const am = Number(params.get("am"));
  const displayName = getReadablePayeeName(pn || pa, "UPI Merchant");
  return {
    name: displayName,
    detail: pa || candidate,
    amount: Number.isFinite(am) && am > 0 ? am : null,
    vpa: pa || null
  };
}

function parseFromEmvQr(raw) {
  if (!/^\d{30,}$/.test(raw)) return null;
  const top = parseTlvData(raw);
  const merchantName = (top["59"] && top["59"][0]) || "";
  const amount = Number((top["54"] && top["54"][0]) || "");

  const accountBlocks = [];
  for (let t = 26; t <= 51; t += 1) {
    const key = String(t).padStart(2, "0");
    if (top[key]) accountBlocks.push(...top[key]);
  }

  const joined = accountBlocks.join("|");
  const vpaMatch = joined.match(/[a-z0-9._-]{2,}@[a-z]{2,}/i);
  const vpa = vpaMatch ? vpaMatch[0] : null;
  if (!merchantName && !vpa) return null;

  return {
    name: merchantName || vpa || "UPI Merchant",
    detail: vpa || merchantName || raw.slice(0, 90),
    amount: Number.isFinite(amount) && amount > 0 ? amount : null,
    vpa
  };
}

function parseNameFromQr(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw) {
    return { name: "Unknown", detail: "Empty QR", amount: null, vpa: null, raw };
  }

  const upiParsed = parseFromUpiText(raw);
  if (upiParsed) {
    return { ...upiParsed, raw };
  }

  const emvParsed = parseFromEmvQr(raw);
  if (emvParsed) {
    return { ...emvParsed, raw };
  }

  if (raw.includes("pa=")) {
    const match = raw.match(/[?&]pa=([^&]+)/i);
    if (match && match[1]) {
      const upi = decodeMaybe(match[1]).trim();
      const pnMatch = raw.match(/[?&]pn=([^&]+)/i);
      const pn = pnMatch ? decodeMaybe(pnMatch[1]).trim() : "";
      const amMatch = raw.match(/[?&]am=([^&]+)/i);
      const am = Number(amMatch ? decodeMaybe(amMatch[1]) : "");
      return {
        name: getReadablePayeeName(pn || upi, "UPI Merchant"),
        detail: upi,
        amount: Number.isFinite(am) && am > 0 ? am : null,
        vpa: upi,
        raw
      };
    }
  }

  try {
    const parsed = JSON.parse(raw);
    const name = parsed.name || parsed.pn || parsed.payee || parsed.merchant || "Unknown";
    const vpa = parsed.pa || parsed.vpa || null;
    const am = Number(parsed.amount || parsed.am);
    return {
      name,
      detail: vpa || raw.slice(0, 90),
      amount: Number.isFinite(am) && am > 0 ? am : null,
      vpa,
      raw
    };
  } catch (_error) {
    // continue plain parsing
  }

  const vpaMatch = raw.match(/[a-z0-9._-]{2,}@[a-z]{2,}/i);
  if (vpaMatch) {
    return {
      name: getReadablePayeeName("", "UPI Merchant"),
      detail: vpaMatch[0],
      amount: null,
      vpa: vpaMatch[0],
      raw
    };
  }

  const firstLine = raw.split(/\r?\n/)[0].trim();
  return {
    name: firstLine.slice(0, 40) || "Scanned Merchant",
    detail: raw.slice(0, 90),
    amount: null,
    vpa: null,
    raw
  };
}

function stopScannerStream() {
  scannerState.running = false;
  if (scannerState.rafId) {
    cancelAnimationFrame(scannerState.rafId);
    scannerState.rafId = 0;
  }

  if (scannerState.stream) {
    scannerState.stream.getTracks().forEach((track) => track.stop());
    scannerState.stream = null;
  }

  if (els.scannerVideo.srcObject) {
    els.scannerVideo.srcObject = null;
  }

  if (scannerState.frameCanvas) {
    scannerState.frameCanvas.width = 0;
    scannerState.frameCanvas.height = 0;
  }

  scannerState.torchOn = false;
  if (els.torchBtn) {
    els.torchBtn.classList.remove("active");
  }
}

function closeScanner() {
  stopScannerStream();
  hideCameraFallback();
  els.scannerScreen.classList.add("hidden");
  els.scannerScreen.setAttribute("aria-hidden", "true");
}

async function createDetector() {
  if (!("BarcodeDetector" in window)) return null;
  try {
    if (typeof BarcodeDetector.getSupportedFormats === "function") {
      const supported = await BarcodeDetector.getSupportedFormats();
      if (supported.length > 0 && !supported.includes("qr_code")) {
        try {
          return new BarcodeDetector();
        } catch (_error) {
          return null;
        }
      }
    }
    return new BarcodeDetector({ formats: ["qr_code"] });
  } catch (_error) {
    try {
      return new BarcodeDetector();
    } catch (_fallbackError) {
      return null;
    }
  }
}

async function detectWithBarcodeDetectorOnVideo() {
  if (!scannerState.detector) return null;

  try {
    const codes = await scannerState.detector.detect(els.scannerVideo);
    if (codes.length > 0) {
      return codes[0].rawValue || "";
    }
  } catch (_error) {
    // fallback below
  }

  const width = els.scannerVideo.videoWidth;
  const height = els.scannerVideo.videoHeight;
  if (!width || !height) return null;

  if (!scannerState.frameCanvas) {
    scannerState.frameCanvas = document.createElement("canvas");
    scannerState.frameCtx = scannerState.frameCanvas.getContext("2d", {
      willReadFrequently: true
    });
  }

  const maxEdge = 1024;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const drawW = Math.max(1, Math.floor(width * scale));
  const drawH = Math.max(1, Math.floor(height * scale));
  scannerState.frameCanvas.width = drawW;
  scannerState.frameCanvas.height = drawH;
  scannerState.frameCtx.drawImage(els.scannerVideo, 0, 0, drawW, drawH);

  try {
    const codes = await scannerState.detector.detect(scannerState.frameCanvas);
    if (codes.length > 0) {
      return codes[0].rawValue || "";
    }
  } catch (_error) {
    // silent fallback
  }

  return null;
}

function decodeWithJsQr() {
  if (typeof window.jsQR !== "function") return null;
  const width = els.scannerVideo.videoWidth;
  const height = els.scannerVideo.videoHeight;
  if (!width || !height) return null;

  if (!scannerState.frameCanvas) {
    scannerState.frameCanvas = document.createElement("canvas");
    scannerState.frameCtx = scannerState.frameCanvas.getContext("2d", {
      willReadFrequently: true
    });
  }

  const maxEdge = 1120;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const drawW = Math.max(1, Math.floor(width * scale));
  const drawH = Math.max(1, Math.floor(height * scale));

  scannerState.frameCanvas.width = drawW;
  scannerState.frameCanvas.height = drawH;
  scannerState.frameCtx.drawImage(els.scannerVideo, 0, 0, drawW, drawH);

  function decodeRegion(x, y, w, h) {
    const data = scannerState.frameCtx.getImageData(x, y, w, h);
    const decoded = window.jsQR(data.data, w, h, { inversionAttempts: "attemptBoth" });
    return decoded ? decoded.data : null;
  }

  let raw = decodeRegion(0, 0, drawW, drawH);
  if (raw) return raw;

  const cropW = Math.floor(drawW * 0.72);
  const cropH = Math.floor(drawH * 0.72);
  const cropX = Math.floor((drawW - cropW) / 2);
  const cropY = Math.floor((drawH - cropH) / 2);
  raw = decodeRegion(cropX, cropY, cropW, cropH);
  if (raw) return raw;

  const tighterW = Math.floor(drawW * 0.58);
  const tighterH = Math.floor(drawH * 0.58);
  const tighterX = Math.floor((drawW - tighterW) / 2);
  const tighterY = Math.floor((drawH - tighterH) / 2);
  return decodeRegion(tighterX, tighterY, tighterW, tighterH);
}

async function captureScanNow() {
  if (!els.scannerVideo.videoWidth || !els.scannerVideo.videoHeight) {
    showToast("Camera frame ready nahi hai");
    return;
  }

  let rawValue = await detectWithBarcodeDetectorOnVideo();

  if (!rawValue) {
    rawValue = decodeWithJsQr();
  }

  if (rawValue) {
    handleScan(rawValue);
    return;
  }

  setScannerStatus("Capture me QR detect nahi hua. Thoda aur pass lao.");
  showToast("QR detect nahi hua, dobara try karo");
}

function decodeBitmapWithJsQr(bitmap) {
  if (typeof window.jsQR !== "function") return null;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  const decoded = window.jsQR(imageData.data, bitmap.width, bitmap.height, {
    inversionAttempts: "attemptBoth"
  });
  return decoded ? decoded.data : null;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image load failed"));
    };
    img.src = url;
  });
}

async function scanFromImageFile(file) {
  if (!file) return;
  setScannerStatus("Image se QR read ho raha hai...");

  try {
    let bitmap = null;
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
    } else {
      bitmap = await loadImageElement(file);
    }

    let rawValue = null;
    if (!scannerState.detector) {
      scannerState.detector = await createDetector();
    }

    if (scannerState.detector) {
      const codes = await scannerState.detector.detect(bitmap);
      if (codes.length > 0) {
        rawValue = codes[0].rawValue || "";
      }
    }

    if (!rawValue) {
      rawValue = decodeBitmapWithJsQr(bitmap);
    }

    if (typeof bitmap.close === "function") {
      bitmap.close();
    }

    if (rawValue) {
      handleScan(rawValue);
      return;
    }

    setScannerStatus("Image me QR detect nahi hua. Clear image try karo.");
    showToast("Image QR detect nahi hua");
  } catch (_error) {
    setScannerStatus("Image read nahi hua. Dobara try karo.");
    showToast("Image scan failed");
  } finally {
    if (els.scanImageInput) {
      els.scanImageInput.value = "";
    }
  }
}

function handleScan(rawValue) {
  const raw = String(rawValue || "").trim();
  if (!raw || raw === scannerState.lastRaw) return;

  scannerState.lastRaw = raw;
  const parsed = parseNameFromQr(raw);
  state.lastScanned = parsed;
  els.scannedName.textContent = parsed.name;
  els.scannedRaw.textContent = parsed.detail;
  setScannerStatus("QR scan ho gaya. Pay screen open ho rahi hai...");
  showToast("QR scanned successfully");
  stopScannerStream();
  setTimeout(() => {
    const payeeInput = parsed.name || parsed.vpa || "UPI Merchant";
    openPay(
      "Pay via QR",
      "UPI ID",
      payeeInput,
      Number.isFinite(parsed.amount) ? parsed.amount : null,
      parsed.detail
    );
  }, 180);
}

async function scanLoop() {
  if (!scannerState.running) return;
  const now = performance.now();
  if (now - scannerState.lastScanAt < 120) {
    scannerState.rafId = requestAnimationFrame(scanLoop);
    return;
  }
  scannerState.lastScanAt = now;

  let rawValue = await detectWithBarcodeDetectorOnVideo();

  if (!rawValue) {
    rawValue = decodeWithJsQr();
  }

  if (rawValue) {
    handleScan(rawValue);
    return;
  }

  setScannerStatus("Scanning chal raha hai... QR box ke andar rakho.");
  scannerState.rafId = requestAnimationFrame(scanLoop);
}

async function optimizeCameraForQr(track) {
  if (!track || typeof track.getCapabilities !== "function") return;
  const caps = track.getCapabilities();
  const advanced = [];

  if (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous")) {
    advanced.push({ focusMode: "continuous" });
  }
  if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes("continuous")) {
    advanced.push({ exposureMode: "continuous" });
  }
  if (Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.includes("continuous")) {
    advanced.push({ whiteBalanceMode: "continuous" });
  }
  if (typeof caps.zoom === "object" && Number.isFinite(caps.zoom.min) && Number.isFinite(caps.zoom.max)) {
    const defaultZoom = Math.min(caps.zoom.max, Math.max(caps.zoom.min, 1.3));
    advanced.push({ zoom: defaultZoom });
  }

  if (!advanced.length) return;
  try {
    await track.applyConstraints({ advanced });
  } catch (_error) {
    // silent fallback
  }
}

function isCameraSecureContext() {
  const host = (window.location && window.location.hostname) || "";
  const isLocalHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".localhost");
  return Boolean(window.isSecureContext || isLocalHost);
}

function prepareScannerVideoElement() {
  if (!els.scannerVideo) return;
  els.scannerVideo.muted = true;
  els.scannerVideo.autoplay = true;
  els.scannerVideo.setAttribute("muted", "");
  els.scannerVideo.setAttribute("autoplay", "");
  els.scannerVideo.setAttribute("playsinline", "true");
  els.scannerVideo.setAttribute("webkit-playsinline", "true");
}

function getCameraErrorMessages(error) {
  const secure = isCameraSecureContext();
  const errName = error && error.name ? error.name : "";

  if (!secure || errName === "SecurityError") {
    return {
      status: "Camera blocked: HTTPS ya localhost URL use karo. Upload QR fallback available hai.",
      toast: "Camera needs HTTPS/localhost"
    };
  }

  if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
    return {
      status: "Camera permission deny hai. Browser settings me allow karke dobara try karo.",
      toast: "Camera permission denied"
    };
  }

  if (errName === "NotReadableError" || errName === "TrackStartError") {
    return {
      status: "Camera already kisi aur app me use ho raha hai. Dusra app band karke rescan karo.",
      toast: "Camera busy in another app"
    };
  }

  if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
    return {
      status: "Is device me camera detect nahi hua.",
      toast: "No camera found"
    };
  }

  if (errName === "OverconstrainedError" || errName === "ConstraintNotSatisfiedError") {
    return {
      status: "Camera profile match nahi hua. Fallback profile try karo ya Upload QR use karo.",
      toast: "Camera profile not supported"
    };
  }

  return {
    status: "Camera start nahi hua. Rescan karo ya Upload QR se scan karo.",
    toast: "Unable to start camera"
  };
}

async function requestCameraStream() {
  const constraintsList = [
    {
      video: {
        facingMode: { exact: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    },
    {
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    },
    {
      video: {
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    },
    { video: true, audio: false }
  ];

  let lastError = null;
  for (const constraints of constraintsList) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (stream) return stream;
    } catch (error) {
      lastError = error;
    }
  }

  if (typeof navigator.mediaDevices.enumerateDevices === "function") {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");
      const ranked = cameras.sort((a, b) => {
        const aBack = /(back|rear|environment)/i.test(a.label || "");
        const bBack = /(back|rear|environment)/i.test(b.label || "");
        return Number(bBack) - Number(aBack);
      });
      for (const camera of ranked) {
        if (!camera.deviceId) continue;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              deviceId: { exact: camera.deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });
          if (stream) return stream;
        } catch (error) {
          lastError = error;
        }
      }
    } catch (_error) {
      // fallback to lastError
    }
  }

  if (lastError) throw lastError;
  throw new Error("Camera stream not available");
}

async function openScanner() {
  closePanels();
  closePay();
  closeDemoConfirm();
  closeSuccess();
  els.scannerScreen.classList.remove("hidden");
  els.scannerScreen.setAttribute("aria-hidden", "false");
  resetScannedResult();
  scannerState.lastRaw = "";
  setScannerStatus("Camera permission allow karein...");
  showCameraFallback("Camera start ho raha hai...", "Permission allow karein.");
  stopScannerStream();
  prepareScannerVideoElement();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    const secure = isCameraSecureContext();
    if (!secure) {
      setScannerStatus("Live camera ke liye HTTPS/localhost chahiye. Upload QR button use karo.");
      showCameraFallback("Camera blocked", "HTTPS/localhost par open karo ya Upload QR use karo.");
      showToast("Open app on HTTPS for live camera");
    } else {
      setScannerStatus("Is browser me live camera support nahi hai. Upload QR button use karo.");
      showCameraFallback("Camera unsupported", "Is browser me camera API support nahi hai.");
      showToast("Camera API not supported");
    }
    return;
  }

  scannerState.detector = await createDetector();
  const jsQrAvailable = typeof window.jsQR === "function";
  const hasQrEngine = Boolean(scannerState.detector || jsQrAvailable);

  try {
    scannerState.stream = await requestCameraStream();

    els.scannerVideo.srcObject = scannerState.stream;
    await els.scannerVideo.play();
    hideCameraFallback();
    await new Promise((resolve) => {
      if (els.scannerVideo.readyState >= 2) {
        resolve();
        return;
      }
      const onReady = () => {
        els.scannerVideo.removeEventListener("loadeddata", onReady);
        resolve();
      };
      els.scannerVideo.addEventListener("loadeddata", onReady, { once: true });
      setTimeout(resolve, 600);
    });
    scannerState.running = true;
    scannerState.lastScanAt = 0;
    const [track] = scannerState.stream.getVideoTracks();
    if (track) {
      track.onended = () => {
        if (scannerState.running) {
          setScannerStatus("Camera stream band ho gaya. Rescan dabao.");
          showToast("Camera stream ended");
        }
      };
    }
    optimizeCameraForQr(track);

    if (!hasQrEngine) {
      setScannerStatus("Camera on hai, lekin QR scanner engine load nahi hua. Internet on karke refresh karo.");
      showToast("QR engine unavailable");
      return;
    }

    setScannerStatus(
      scannerState.detector
        ? "QR code ko frame ke andar lao."
        : "Fallback scanner active: QR ko stable rakho ya Upload QR use karo."
    );
    scannerState.rafId = requestAnimationFrame(scanLoop);
  } catch (error) {
    const message = getCameraErrorMessages(error);
    setScannerStatus(message.status);
    showCameraFallback("Camera issue", message.status);
    showToast(message.toast);
  }
}

async function toggleTorch() {
  if (!scannerState.stream) {
    showToast("Torch use karne ke liye scanner start karo");
    return;
  }

  const [track] = scannerState.stream.getVideoTracks();
  if (!track) {
    showToast("Camera track unavailable");
    return;
  }

  const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : {};
  if (!caps.torch) {
    showToast("Is device me torch supported nahi hai");
    return;
  }

  try {
    scannerState.torchOn = !scannerState.torchOn;
    await track.applyConstraints({ advanced: [{ torch: scannerState.torchOn }] });
    if (els.torchBtn) {
      els.torchBtn.classList.toggle("active", scannerState.torchOn);
      const icon = els.torchBtn.querySelector("span");
      if (icon) {
        icon.textContent = scannerState.torchOn ? "flashlight_off" : "flashlight_on";
      }
    }
  } catch (_error) {
    scannerState.torchOn = false;
    showToast("Torch toggle failed");
  }
}

async function rescan() {
  stopScannerStream();
  await openScanner();
}

function renderSearch(query = "") {
  const text = query.trim().toLowerCase();
  const list = searchableServices.filter((item) => item.toLowerCase().includes(text));

  if (list.length === 0) {
    els.searchResults.innerHTML = "<p>No service found</p>";
    return;
  }

  els.searchResults.innerHTML = list
    .map(
      (item) =>
        `<button class="result-item action" data-action="search-${item
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}">${item}</button>`
    )
    .join("");
}

function renderAlerts() {
  if (!state.alerts.length) {
    els.alertsList.innerHTML = "<li><small>No alerts yet</small></li>";
    return;
  }
  els.alertsList.innerHTML = state.alerts
    .map((alert, idx) => `<li><strong>Alert ${idx + 1}</strong><br /><small>${alert}</small></li>`)
    .join("");
}

function renderHistory() {
  if (!state.history.length) {
    const empty = "<li class=\"history-item\"><div><strong>No transactions yet</strong><br /><small>New payments will appear here</small></div></li>";
    els.historyList.innerHTML = empty;
    els.fullHistoryList.innerHTML = empty;
    return;
  }
  const groups = { Today: [], Yesterday: [], Older: [] };
  state.history.forEach((entry) => {
    const timeText = String(entry.time || "").toLowerCase();
    if (timeText.includes("today")) {
      groups.Today.push(entry);
    } else if (timeText.includes("yesterday")) {
      groups.Yesterday.push(entry);
    } else {
      groups.Older.push(entry);
    }
  });

  const buildItems = (list) =>
    list
      .map((entry) => {
        const sign = entry.type === "Paid" ? "-" : "+";
        return `<li class="history-item"><div><strong>${entry.party}</strong><br /><small>${entry.time} • ${entry.ref}</small></div><div><strong>${sign}₹${entry.amount}</strong><br /><small>${entry.type}</small></div></li>`;
      })
      .join("");

  let markup = "";
  ["Today", "Yesterday", "Older"].forEach((label) => {
    if (!groups[label].length) return;
    markup += `<li class="history-group">${label}</li>`;
    markup += buildItems(groups[label]);
  });

  els.historyList.innerHTML = markup;
  els.fullHistoryList.innerHTML = markup;
}

function formatStatusTime(date) {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function updateStatusTime() {
  if (!els.statusTime) return;
  els.statusTime.textContent = formatStatusTime(new Date());
}

function scheduleStatusTimeTick() {
  updateStatusTime();
  const now = new Date();
  const delay = (60 - now.getSeconds()) * 1000 + 50;
  setTimeout(scheduleStatusTimeTick, delay);
}

function updateBatteryUi(level) {
  if (!els.batteryFill || !els.batteryPercent) return;
  const percent = Math.max(5, Math.min(100, Math.round(level * 100)));
  els.batteryFill.style.width = `${percent}%`;
  els.batteryPercent.textContent = `${percent}%`;
  if (percent <= 20) {
    els.batteryFill.style.background = "linear-gradient(90deg, #ff7a7a, #ff5252)";
  } else {
    els.batteryFill.style.background = "linear-gradient(90deg, #62f2b2, #2bd27f)";
  }
}

function initBatteryStatus() {
  if (!("getBattery" in navigator)) {
    updateBatteryUi(0.72);
    return;
  }
  navigator.getBattery().then((battery) => {
    const refresh = () => updateBatteryUi(battery.level);
    refresh();
    battery.addEventListener("levelchange", refresh);
    battery.addEventListener("chargingchange", refresh);
  }).catch(() => {
    updateBatteryUi(0.72);
  });
}

function smartAction(action) {
  if (action.startsWith("search-")) {
    showToast(`${action.replace("search-", "").replace(/-/g, " ")} opened`);
    return;
  }

  switch (action) {
    case "open-scanner":
      openScanner();
      break;
    case "close-scanner":
      closeScanner();
      setActiveNav("home");
      break;
    case "scan-image":
      if (els.scanImageInput) {
        els.scanImageInput.click();
      }
      break;
    case "toggle-torch":
      toggleTorch();
      break;
    case "rescan":
      rescan();
      break;
    case "capture-scan":
      captureScanNow();
      break;
    case "pay-scanned":
      if (!state.lastScanned || !state.lastScanned.name || state.lastScanned.name === "-") {
        showToast("Pehle QR scan karo");
        return;
      }
      const payeeInput = state.lastScanned.name || state.lastScanned.vpa || "UPI Merchant";
      openPay(
        "Pay via QR",
        "UPI ID",
        payeeInput,
        Number.isFinite(state.lastScanned.amount) ? state.lastScanned.amount : null
      );
      break;
    case "proceed-pay": {
      const party = els.payeeName.textContent.trim();
      const amount = Number(els.payAmountInput.value);
      if (!party || !Number.isFinite(amount) || amount <= 0) {
        showToast("Valid amount dalo");
        return;
      }
      startPaymentFlow(party, amount);
      break;
    }
    case "open-silver":
      showToast("Silver savings offer opened");
      break;
    case "close-pay":
      closePay();
      break;
    case "cancel-demo":
      closeDemoConfirm();
      resetPendingPayment(true);
      break;
    case "confirm-demo": {
      const demoCode = els.demoCodeInput.value.trim();
      if (!/^\d{4,6}$/.test(demoCode)) {
        showToast("Enter any 4–6 digit demo code");
        return;
      }
      void unlockSuccessAudio();
      completeDemoPayment();
      break;
    }
    case "close-panel":
      closePanels();
      setActiveNav("home");
      break;
    case "close-success":
      closeSuccess();
      setActiveNav("home");
      break;
    case "view-details":
      {
        const payment = getLatestPayment();
        if (!payment) {
          showToast("No transaction found");
          break;
        }
        showPaymentDetailsToast(payment);
      }
      break;
    case "share-receipt":
      shareLatestReceipt();
      break;
    case "transfer-mobile":
      openPay("Pay to Mobile Number", "98xxxxxx10");
      break;
    case "transfer-bank":
      openPay("Transfer to Bank", "Account / UPI ID");
      break;
    case "receive-money":
      openScanner();
      break;
    case "mobile-recharge":
      openPay("Mobile Recharge", "Mobile number");
      break;
    case "credit-card":
      openPay("Credit Card Bill", "Card Number");
      break;
    case "electricity-bill":
      openPay("Electricity Bill", "Consumer Number");
      break;
    case "loan-repayment":
      openPay("Loan Repayment", "Loan ID");
      break;
    case "lpg":
      openPay("Book LPG Cylinder", "Consumer ID");
      break;
    case "open-history":
      openPanel("historyPanel");
      break;
    case "more-recharge":
      document.getElementById("loansSection").scrollIntoView({ behavior: "smooth" });
      showToast("More recharge options opened");
      break;
    case "more-loans":
      document.getElementById("goldSection").scrollIntoView({ behavior: "smooth" });
      showToast("More loans opened");
      break;
    case "more-gold":
      document.getElementById("insuranceSection").scrollIntoView({ behavior: "smooth" });
      showToast("More gold options opened");
      break;
    case "refer":
      state.referral += 25;
      showToast(`Referral bonus now ₹${state.referral}`);
      persistAppState();
      break;
    case "daily-savings":
      state.savingsOn = !state.savingsOn;
      showToast(state.savingsOn ? "Daily savings started" : "Daily savings paused");
      persistAppState();
      break;
    case "check-balance":
      showToast("Available balance: ₹12,840");
      break;
    case "install-app":
      if (!state.installPromptEvent) {
        showToast("Browser menu se install karo");
        return;
      }
      state.installPromptEvent.prompt();
      state.installPromptEvent.userChoice.finally(() => {
        state.installPromptEvent = null;
        if (els.installBtn) {
          els.installBtn.classList.add("hidden");
        }
      });
      break;
    default:
      showToast(`${action.replace(/-/g, " ")} opened`);
      break;
  }
}

window.addEventListener("click", (event) => {
  const actionNode = event.target.closest("[data-action]");
  if (actionNode) {
    smartAction(actionNode.dataset.action);
    return;
  }

  const navNode = event.target.closest("[data-nav]");
  if (navNode) {
    const panel = panelMap[navNode.dataset.nav];
    if (!panel) {
      closePanels();
      closeScanner();
      closeDemoConfirm();
      resetPendingPayment(true);
      hideLoading();
      closeSuccess();
      setActiveNav("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    closeScanner();
    closeDemoConfirm();
    closeSuccess();
    openPanel(panel);
  }
});

els.searchInput.addEventListener("input", (event) => {
  renderSearch(event.target.value);
});

if (els.scanImageInput) {
  els.scanImageInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) {
      scanFromImageFile(file);
    }
  });
}

if (els.successAttachmentInput) {
  els.successAttachmentInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file || !els.attachmentPreview || !els.attachmentPreviewWrap) return;
    if (state.attachmentObjectUrl) {
      URL.revokeObjectURL(state.attachmentObjectUrl);
      state.attachmentObjectUrl = null;
    }
    const url = URL.createObjectURL(file);
    state.attachmentObjectUrl = url;
    els.attachmentPreview.src = url;
    els.attachmentPreviewWrap.classList.remove("hidden");
  });
}

els.payAmountInput.addEventListener("input", () => {
  setProceedEnabled();
});

els.demoCodeInput.addEventListener("input", () => {
  els.demoCodeInput.value = els.demoCodeInput.value.replace(/\D/g, "").slice(0, 6);
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePanels();
    closePay();
    closeDemoConfirm();
    resetPendingPayment(true);
    closeScanner();
    hideLoading();
    closeSuccess();
    setActiveNav("home");
  }
});

loadAppState();
renderSearch();
renderAlerts();
renderHistory();
initPwa();
initSuccessAudioUnlock();
initHeroRotator();
initViewportSupport();
scheduleStatusTimeTick();
initBatteryStatus();
