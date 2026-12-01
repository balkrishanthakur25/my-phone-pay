import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useQrScanner from "./useQrScanner.js";
import successPromotions from "../reference-promo-demo.jpg";
import successSoundUrl from "../sounds/payment-success.mp3";

const STORAGE_KEY = "pay_demo_state_v1";
const SERVICES = [
  "To Mobile Number", "To Bank & Self A/c", "Receive Money", "Check Balance",
  "Mobile Recharge", "Credit Card Bill", "Electricity Bill", "Loan Repayment",
  "Personal Loan", "Mutual Funds Loan", "Gold Loan", "Credit Score",
  "Buy Gold", "Buy 999 Silver", "Bike Insurance", "Car Insurance", "Health Insurance", "Life Insurance"
];
const TILES = [
  ["Mobile Recharge", "battery_charging_full", "mobile-recharge"],
  ["Credit Card Bill", "credit_card", "credit-card"],
  ["Electricity Bill", "lightbulb", "electricity-bill"],
  ["Loan Repayment", "account_balance_wallet", "loan-repayment"],
  ["Personal Loan", "person", "personal-loan"],
  ["Mutual Funds Loan", "monitoring", "mutual-loan"],
  ["Gold Loan", "diamond", "gold-loan"],
  ["Credit Score", "speed", "credit-score"],
  ["Buy Gold", "token", "buy-gold"],
  ["Daily Gold with ₹10", "savings", "daily-gold"],
  ["Buy 999 Silver", "currency_exchange", "buy-999-silver"],
  ["Daily Silver with ₹10", "water_drop", "daily-silver"],
  ["Bike", "two_wheeler", "bike-insurance"],
  ["Car", "directions_car", "car-insurance"],
  ["Health", "medical_services", "health-insurance"],
  ["Life", "shield", "life-insurance"]
];

const ICON_FALLBACKS = {
  account_balance: "▤", account_balance_wallet: "▣", battery_charging_full: "ϟ",
  call: "☎", credit_card: "▱", currency_exchange: "⇄", currency_rupee: "₹",
  diamond: "◇", directions_car: "▰", download: "↓", flashlight_off: "○",
  flashlight_on: "✦", flip_camera_android: "↻", help: "?", history: "◷",
  home: "⌂", imagesmode: "▧", lightbulb: "◉", medical_services: "+",
  monitoring: "⌁", notifications: "♧", person: "●", qr_code_scanner: "▦",
  savings: "▣", search: "⌕", shield: "⬟", speed: "◴", token: "◆", water_drop: "◉",
  two_wheeler: "▰"
};

function Icon({ children, className = "" }) {
  return <span aria-hidden="true" data-fallback={ICON_FALLBACKS[children] || "•"} className={`material-symbols-rounded ${className}`.trim()}>{children}</span>;
}

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return Array.isArray(saved.history) ? saved.history.map((item) => ({
      party: String(item.party && item.party !== "UPI recipient" ? item.party : (item.source === "qr" ? "Name not included in QR" : "Recipient name unavailable")),
      amount: Number(item.amount) || 0,
      detail: String(item.detail || ""),
      source: String(item.source || ""),
      time: String(item.time || ""),
      fullDate: String(item.fullDate || ""),
      type: "Demo preview · not paid",
      verified: false
    })).slice(0, 80) : [];
  } catch {
    return [];
  }
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true
  }).format(date).replace(",", " at").replace(/\b(am|pm)\b/i, (period) => period.toUpperCase());
}

let successAudioBytesPromise;
const successAudioBuffers = new WeakMap();

function preloadSuccessAudio() {
  if (!successAudioBytesPromise) {
    successAudioBytesPromise = fetch(successSoundUrl, { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`Success audio request failed (${response.status})`);
        return response.arrayBuffer();
      })
      .catch((error) => {
        successAudioBytesPromise = null;
        console.warn("Could not preload supplied payment success sound", error);
        return null;
      });
  }
  return successAudioBytesPromise;
}

function loadSuccessAudioBuffer(context) {
  if (!context) return Promise.resolve(null);
  if (successAudioBuffers.has(context)) return successAudioBuffers.get(context);
  const bufferPromise = preloadSuccessAudio().then(async (audioBytes) => {
    if (!audioBytes) return null;
    try {
      return await context.decodeAudioData(audioBytes.slice(0));
    } catch (error) {
      console.warn("Could not decode supplied payment success sound", error);
      return null;
    }
  });
  successAudioBuffers.set(context, bufferPromise);
  return bufferPromise;
}

function waitForSuccessAudio(bufferPromise) {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(null), 1200);
    bufferPromise.then((buffer) => {
      clearTimeout(timeout);
      resolve(buffer);
    }, () => {
      clearTimeout(timeout);
      resolve(null);
    });
  });
}

async function playSuccessSound(context, soundKey, playedSounds, unlockPromise, bufferPromise) {
  if (!context || playedSounds.has(soundKey)) return false;
  try {
    const buffer = await waitForSuccessAudio(bufferPromise);
    if (!buffer) return false;
    if (unlockPromise) await unlockPromise;
    if (context.state !== "running") await context.resume();
    if (context.state !== "running" || playedSounds.has(soundKey)) return false;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(context.currentTime + 0.015);
    playedSounds.add(soundKey);
    return true;
  } catch (error) {
    console.warn("Could not play supplied payment success sound", error);
    return false;
  }
}

function createReceiptImage(payment, receiptText, verified) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1180;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const fillRoundedRect = (x, y, width, height, radius) => {
      context.beginPath();
      if (typeof context.roundRect === "function") context.roundRect(x, y, width, height, radius);
      else context.rect(x, y, width, height);
      context.fill();
    };

    context.fillStyle = "#f5f5f7";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#101116";
    context.fillRect(0, 0, canvas.width, 190);
    context.fillStyle = "#ffffff";
    context.font = "700 42px Arial, sans-serif";
    context.fillText("PayFlow", 58, 76);
    context.font = "500 25px Arial, sans-serif";
    context.fillStyle = "#b8bac7";
    context.fillText(verified ? "PAYMENT RECEIPT" : "DEMO PREVIEW", 58, 126);

    context.fillStyle = verified ? "#168344" : "#9b5400";
    fillRoundedRect(58, 222, 784, 84, 18);
    context.fillStyle = "#ffffff";
    context.font = "700 28px Arial, sans-serif";
    context.fillText(verified ? "PAYMENT VERIFIED" : "NOT PAID · NO PAYMENT PROCESSED", 82, 274);

    context.fillStyle = "#ffffff";
    fillRoundedRect(58, 342, 784, 550, 24);
    context.fillStyle = "#727581";
    context.font = "600 22px Arial, sans-serif";
    context.fillText("RECIPIENT", 92, 400);
    context.fillStyle = "#17181d";
    context.font = "700 34px Arial, sans-serif";
    context.fillText(String(payment.party || (payment.source === "qr" ? "Name not included in QR" : "Recipient name unavailable")).slice(0, 34), 92, 452);
    context.fillStyle = "#626570";
    context.font = "24px Arial, sans-serif";
    context.fillText(String(payment.detail || "Recipient details unavailable · unverified").slice(0, 48), 92, 498);

    context.strokeStyle = "#e3e4e8";
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(92, 536); context.lineTo(808, 536); context.stroke();
    context.fillStyle = "#727581";
    context.font = "600 22px Arial, sans-serif";
    context.fillText(verified ? "AMOUNT" : "PREVIEW AMOUNT · NOT TRANSFERRED", 92, 594);
    context.fillStyle = "#17181d";
    context.font = "700 58px Arial, sans-serif";
    context.fillText(`₹${Number(payment.amount).toLocaleString("en-IN")}`, 92, 670);
    context.fillStyle = "#626570";
    context.font = "24px Arial, sans-serif";
    context.fillText(payment.fullDate || "Time unavailable", 92, 730);
    context.fillText(`Transaction ID: ${verified ? (payment.transactionId || "Not provided") : "None"}`, 92, 780);
    context.fillText(`UPI reference: ${verified ? (payment.upiReference || "Not provided") : "None"}`, 92, 824);

    context.fillStyle = "#555965";
    context.font = "22px Arial, sans-serif";
    context.fillText(verified ? "Verified transaction information supplied by the provider." : "This demo preview is not a payment receipt or proof of payment.", 58, 970, 784);
    context.fillText("No UPI PIN is collected or stored by PayFlow.", 58, 1012);

    const dataUrl = canvas.toDataURL("image/png");
    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return new File([bytes], verified ? "payflow-receipt.png" : "payflow-demo-preview.png", { type: "image/png" });
  } catch {
    return null;
  }
}

function Home({ history, onAction, activeNav, onNav }) {
  const tile = (title, icon, action) => (
    <button key={action} className="tile action" onClick={() => onAction(action)}>
      <b><Icon className="icon-glyph tile-glyph">{icon}</Icon></b><span>{title}</span>
    </button>
  );
  const groups = useMemo(() => {
    const today = history.filter((entry) => entry.time?.toLowerCase().includes("today"));
    const older = history.filter((entry) => !entry.time?.toLowerCase().includes("today"));
    return [["Today", today], ["Older", older]].filter(([, list]) => list.length);
  }, [history]);

  return (
    <main className="app" id="appRoot">
      <header className="hero">
        <div className="top-tools">
          <button className="avatar-btn action" onClick={() => onAction("profile")} aria-label="Profile"><span>P</span></button>
          <span className="brand-mark" aria-hidden="true"><img src="/icon-192.png?v=4" alt="" /></span><strong className="brand-name">PayFlow</strong>
          <button className="circle-btn action" onClick={() => onAction("help")} aria-label="Help"><Icon>help</Icon></button>
          <button className="circle-btn install-btn action hidden" id="installBtn" onClick={() => onAction("install-app")} aria-label="Install app"><Icon>download</Icon></button>
        </div>
        <button className="credit-hero action" onClick={() => onAction("credit-score")}>
          <span className="credit-copy"><small>PAYFLOW TOOLS</small><strong>Keep track of<br />your credit score</strong><span className="credit-cta">Explore tools <span aria-hidden="true">→</span></span></span>
          <span className="credit-gauge" aria-hidden="true"><i></i><b></b></span>
        </button>
      </header>

      <section className="section section-money" id="homeSection">
        <div className="section-head"><h2>Money Transfers</h2><button className="refer-pill action" onClick={() => onAction("refer")}>Invite friends</button></div>
        <div className="quick-grid">
          <button className="quick-item action" onClick={() => onAction("transfer-mobile")}><span className="quick-icon"><Icon className="icon-glyph">call</Icon></span><small>To Mobile Number</small></button>
          <button className="quick-item action" onClick={() => onAction("transfer-bank")}><span className="quick-icon"><Icon className="icon-glyph">account_balance</Icon></span><small>To Bank &amp; Self A/c</small></button>
          <button className="quick-item action" onClick={() => onAction("wallet")}><span className="quick-icon"><Icon className="icon-glyph">account_balance_wallet</Icon></span><small>PayFlow Wallet</small></button>
          <button className="quick-item action" onClick={() => onAction("check-balance")}><span className="quick-icon"><Icon className="icon-glyph">currency_rupee</Icon></span><small>Check Balance</small></button>
        </div>
        <div className="chip-row"><button className="soft-chip action" onClick={() => onAction("demo-info")}>Demo mode · no money moves</button><button className="soft-chip action" onClick={() => onAction("open-scanner")}>Scan a UPI QR →</button></div>
      </section>

      <section className="section"><h2>Recharge &amp; Bills</h2><div className="tile-grid">{TILES.slice(0, 4).map(([title, icon, action]) => tile(title, icon, action))}</div><div className="more-row"><button className="wide-btn action" onClick={() => onAction("lpg")}>Book an LPG cylinder</button><button className="more-btn action" onClick={() => onAction("more-recharge")}>More →</button></div></section>
      <section className="section" id="loansSection"><h2>Loans</h2><div className="tile-grid">{TILES.slice(4, 8).map(([title, icon, action]) => tile(title, icon, action))}</div><div className="more-row"><button className="wide-btn action" onClick={() => onAction("mutual-loan")}>Get Mutual fund loans</button><button className="more-btn action" onClick={() => onAction("more-loans")}>More →</button></div></section>
      <section className="section" id="goldSection"><h2>Gold &amp; Silver</h2><div className="tile-grid">{TILES.slice(8, 12).map(([title, icon, action]) => tile(title, icon, action))}</div><div className="more-row"><button className="wide-btn action" onClick={() => onAction("daily-gold")}>Resume daily Gold savings</button><button className="more-btn action" onClick={() => onAction("more-gold")}>More →</button></div></section>
      <button className="green-banner action" onClick={() => onAction("credit-score")}><p>PayFlow demo</p><h3>Explore financial tools →</h3></button>
      <section className="section" id="insuranceSection"><h2>Insurance</h2><div className="tile-grid">{TILES.slice(12).map(([title, icon, action]) => tile(title, icon, action))}</div></section>
      <section className="section history" id="historySection"><div className="section-head"><h2>History</h2><button className="refer-pill action" onClick={() => onAction("open-history")}>View All</button></div><HistoryList groups={groups} /></section>
      <nav className="bottom-nav">
        <button className={`nav-item ${activeNav === "home" ? "active" : ""}`} onClick={() => onNav("home")}><Icon className="nav-glyph">home</Icon><span>Home</span></button>
        <button className={`nav-item ${activeNav === "search" ? "active" : ""}`} onClick={() => onNav("search")}><Icon className="nav-glyph">search</Icon><span>Search</span></button>
        <button className="scan-btn action" onClick={() => onAction("open-scanner")}><Icon>qr_code_scanner</Icon></button>
        <button className={`nav-item ${activeNav === "alerts" ? "active" : ""}`} onClick={() => onNav("alerts")}><Icon className="nav-glyph">notifications</Icon><span>Alerts</span></button>
        <button className={`nav-item ${activeNav === "history" ? "active" : ""}`} onClick={() => onNav("history")}><Icon className="nav-glyph">history</Icon><span>History</span></button>
      </nav>
    </main>
  );
}

function HistoryList({ groups }) {
  if (!groups.length) return <ul><li className="history-item"><div><strong>No demo previews yet</strong><br /><small>New previews will appear here</small></div></li></ul>;
  return <ul>{groups.map(([label, list]) => <React.Fragment key={label}><li className="history-group">{label}</li>{list.map((entry, index) => <li className="history-item" key={`${entry.fullDate}-${index}`}><div><strong>{entry.party}</strong><br /><small>{entry.time}</small></div><div><strong>₹{entry.amount}</strong><br /><small>{entry.type}</small></div></li>)}</React.Fragment>)}</ul>;
}

function Scanner({ scanner, scanned, onClose, onFile, onPay, onRescan }) {
  const uploadRef = useRef(null);
  const readFile = async (event) => {
    const file = event.target.files?.[0];
    if (file) onFile(await scanner.scanFile(file));
    event.target.value = "";
  };
  return (
    <section className="scanner-screen" aria-label="QR scanner">
      <div className="scanner-top scanner-headline"><button className="back-btn action" onClick={onClose} aria-label="Close scanner">←</button><div><h3>Scan any QR</h3><p>Use camera or choose a saved QR image</p></div><button className="circle-btn action" onClick={scanner.showHelp} aria-label="Scanner help"><Icon>help</Icon></button></div>
      <div className="camera-wrap"><video id="scannerVideo" ref={scanner.videoRef} autoPlay muted playsInline aria-label="Live QR scanner camera preview" /><div className="scan-box" aria-hidden="true"><i className="scan-corner top-left" /><i className="scan-corner top-right" /><i className="scan-corner bottom-left" /><i className="scan-corner bottom-right" /></div></div>
      <p className="scanner-status">{scanner.status}</p>
      {scanned && <div className="scanner-result"><small>{scanned.name ? "QR name · unverified" : "Name not included in QR"}</small>{scanned.name && <strong>{scanned.name}</strong>}<span>{scanned.detail}</span>{scanned.amount && <span>QR amount: ₹{scanned.amount}</span>}</div>}
      <div className="scanner-tools">
        <button type="button" className="tool-btn action" onClick={() => uploadRef.current?.click()} aria-label="Choose a QR image from gallery"><Icon>imagesmode</Icon></button>
        <button className={`tool-btn action ${scanner.torchOn ? "active" : ""}`} onClick={scanner.toggleTorch} aria-label="Toggle torch"><Icon>{scanner.torchOn ? "flashlight_off" : "flashlight_on"}</Icon></button>
        <button className="tool-btn action" onClick={scanner.switchCamera} aria-label="Switch camera"><Icon>flip_camera_android</Icon></button>
      </div>
      <div className="scanner-tool-labels"><span>Upload QR</span><span>Torch</span><span>Switch camera</span></div>
      <div className="scanner-actions"><button className="ghost action" onClick={onRescan}>Rescan</button><button className="ghost action" onClick={scanner.captureNow}>Capture</button><button className="primary action" onClick={onPay} disabled={!scanned}>Pay</button><input ref={uploadRef} type="file" accept="image/*" hidden onChange={readFile} /></div>
      <canvas ref={scanner.canvasRef} hidden />
    </section>
  );
}

function PayScreen({ recipient, amount, setAmount, message, setMessage, onBack, onSubmit }) {
  const recipientName = recipient.name || (recipient.source === "qr" ? "Name not included in QR" : "Recipient name unavailable");
  return <section className="pay-screen" aria-label="Enter payment amount">
    <header className="pay-header"><button className="back-btn action" onClick={onBack}>←</button><h2>Pay</h2><button className="circle-btn action" aria-label="Help"><Icon>help</Icon></button></header>
    <div className="pay-body"><div className="pay-user-card"><div className="pay-avatar">{recipient.name?.[0]?.toUpperCase() || "?"}</div><div className="pay-user-meta"><h3>{recipientName}</h3><p>Name from QR or entry · not verified</p><small className="payee-detail">{recipient.detail}</small></div>
      <div className="pay-input-wrap active"><label htmlFor="payAmountInput">₹ Enter amount</label><input id="payAmountInput" type="number" min="0.01" max="10000000" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Enter amount" /></div>
      <div className="pay-input-wrap"><label htmlFor="payMessageInput">Add a message (optional)</label><input id="payMessageInput" type="text" maxLength="120" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add a message (optional)" /></div>
    </div></div>
    <p className="demo-pay-note">Demo only. This does not send money or use a bank account.</p><button className="pay-bottom-btn action" onClick={onSubmit} disabled={!Number(amount) || Number(amount) <= 0}>Proceed</button>
  </section>;
}

function DemoPinScreen({ recipient, amount, onBack, onContinue }) {
  const [demoDigitCount, setDemoDigitCount] = useState(0);
  const recipientName = recipient.name || (recipient.source === "qr" ? "Name not included in QR" : "Recipient name unavailable");
  const keypadKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "×", "0", "✓"];
  const addDemoDigit = () => setDemoDigitCount((count) => Math.min(6, count + 1));
  const removeDemoDigit = () => setDemoDigitCount((count) => Math.max(0, count - 1));
  const continueDemo = () => { if (demoDigitCount === 6) onContinue(); };
  return <section className="demo-pin-screen" aria-label="Demo UPI PIN confirmation">
    <header className="pay-header"><button className="back-btn action" onClick={onBack} aria-label="Back to payment details">←</button><h2>UPI authorization</h2><span className="demo-pin-lock" aria-hidden="true">DEMO</span></header>
    <div className="demo-pin-content">
      <span className="demo-pin-badge">DEMO</span>
      <div className="demo-pin-symbol" aria-hidden="true"><Icon>account_balance</Icon></div>
      <h2>Enter 6-digit UPI PIN</h2>
      <p>Demo authorization for <strong>₹{amount}</strong> to <strong>{recipientName}</strong>.</p>
      <div className="demo-pin-dots" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <i className={index < demoDigitCount ? "is-filled" : ""} key={index} />)}</div>
      <p className="demo-pin-safety">DEMO only · Do not enter your real UPI PIN. Tap any six keys to simulate authorization; digits are never read or saved.</p>
      <div className="demo-pin-keypad">{keypadKeys.map((key, index) => {
        const isDelete = index === 9;
        const isConfirm = index === 11;
        const action = isDelete ? removeDemoDigit : isConfirm ? continueDemo : addDemoDigit;
        const label = isDelete ? "Remove one demo digit" : isConfirm ? "Confirm demo PIN" : `Demo keypad key ${key}`;
        return <button type="button" className={isDelete || isConfirm ? "demo-pin-key-action" : ""} key={`${key}-${index}`} aria-label={label} disabled={isConfirm && demoDigitCount < 6} onClick={() => action()}>{key}</button>;
      })}</div>
    </div>
    <button className="pay-bottom-btn action" onClick={continueDemo} disabled={demoDigitCount < 6}>Continue</button>
  </section>;
}

function PaymentFailure({ message, onRetry, onBack }) {
  return <section className="payment-failure" role="alert">
    <div className="failure-icon" aria-hidden="true">!</div>
    <span className="demo-pin-badge">DEMO</span>
    <h2>Payment not confirmed</h2>
    <p>{message || "The demo service could not confirm this payment."}</p>
    <p className="failure-note">No payment was completed. You can retry when the service is available.</p>
    <div className="failure-actions"><button className="ghost action" onClick={onBack}>Back</button><button className="primary action" onClick={onRetry}>Try again</button></div>
  </section>;
}

function RecipientEntry({ mode, value, setValue, onBack, onContinue }) {
  const isMobile = mode === "mobile";
  return <section className="upi-entry-screen"><header className="pay-header"><button className="back-btn action" onClick={onBack}>←</button><h2>{isMobile ? "Enter mobile number" : "Enter UPI ID"}</h2><button className="circle-btn action"><Icon>help</Icon></button></header><div className="upi-entry-body"><p>{isMobile ? "Enter a number for a demo preview. PayFlow cannot look up its owner." : "Enter a UPI ID for a demo preview. PayFlow cannot verify the account owner or send funds."}</p><label htmlFor="recipientInput">{isMobile ? "Mobile number" : "UPI ID"}</label><input id="recipientInput" autoComplete="off" inputMode={isMobile ? "numeric" : "email"} maxLength={isMobile ? 10 : 100} placeholder={isMobile ? "10-digit mobile number" : "name@bank"} value={value} onChange={(event) => setValue(event.target.value)} /><button className="primary action" onClick={onContinue}>Continue</button></div></section>;
}

function PaymentResult({ payment, onDone, onDetails, onShare, onSplit }) {
  if (!payment) return null;
  const verified = payment.verified === true;
  const recipientName = payment.party || (payment.source === "qr" ? "Name not included in QR" : "Recipient name unavailable");
  const profileImage = verified && typeof payment.profileImage === "string" ? payment.profileImage : "";
  const receiverLabel = verified
    ? (payment.maskedMobile || payment.detail || "Recipient verified")
    : (payment.detail ? `${payment.source === "qr" ? "UPI ID · " : ""}${payment.detail} · unverified` : "Recipient details · not available");
  return <section className="success-screen" aria-label={verified ? "Verified payment result" : "Demo payment result"}>
    <div className="success-main"><div className="success-check" aria-label={verified ? "Payment verified successful" : "Demo payment simulation successful"}><svg viewBox="0 0 48 48" aria-hidden="true"><path d="m13 25 8 8L36 16" /></svg></div><h2>Payment Successful</h2><p>{payment.fullDate}</p></div>
    <article className="success-card"><div className="success-recipient-row"><div className="success-avatar">{profileImage ? <img src={profileImage} alt="" onError={(event) => { event.currentTarget.hidden = true; }} /> : <Icon>person</Icon>}</div><div className="success-recipient-content"><div className="success-user-meta"><h3>{recipientName}</h3><small>{receiverLabel}</small></div>
      <div className="success-money-row"><p className="success-amount">₹{payment.amount}</p><button className="split-expense action" onClick={onSplit}>Split Expense</button></div></div></div>
      <div className="success-actions"><button className="ghost action" onClick={onDetails}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.75h7l4.25 4.3v12.2H7z"/><path d="M14 3.75v4.5h4.25M10 12h5M10 15.5h5"/></svg>View Details</button><button className="ghost action" onClick={onShare}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.4-4.5M8.3 13.2l7.4 4.5"/></svg>Share Receipt</button></div>
      {!verified && <span className="success-demo-tag">DEMO</span>}
    </article>
    {!verified && <img className="success-promotions" src={successPromotions} alt="Cashback reward banner and Minimalist skincare advertisement" />}
    <button className="done-btn action" onClick={onDone}>Done</button>
  </section>;
}

function DetailsDialog({ payment, onClose }) {
  if (!payment) return null;
  const verified = payment.verified === true;
  const lines = [
    ["Status", verified ? "Verified by payment provider" : "Not processed · Demo"],
    ["Recipient", payment.party || (payment.source === "qr" ? "Name not included in QR" : "Recipient name unavailable")],
    [payment.source === "qr" ? "UPI ID" : "Recipient detail", payment.detail || "Not available · unverified"],
    ["Amount", `₹${payment.amount}`],
    [verified ? "Date and time" : "Preview time", payment.fullDate || "Not available"],
    ...(!verified && payment.previewId ? [["Demo reference", payment.previewId]] : []),
    ["Payment method", payment.method || "None · no payment processed"],
    ["Transaction ID", verified ? (payment.transactionId || "Not provided by provider") : "None · no payment processed"],
    ["UPI reference", verified ? (payment.upiReference || "Not provided by provider") : "None · no payment processed"],
    ["Sender details", payment.sender || "Not available"]
  ];
  return <div className="details-backdrop" role="presentation" onClick={onClose}><section className="transaction-details" role="dialog" aria-modal="true" aria-labelledby="detailsTitle" onClick={(event) => event.stopPropagation()}><div className="details-head"><h2 id="detailsTitle">Payment details</h2><button className="circle-btn action" onClick={onClose} aria-label="Close details">×</button></div><dl>{lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p>PayFlow is running in demo mode. This record is not proof of payment.</p></section></div>;
}

function App() {
  const [screen, setScreen] = useState("home");
  const [activeNav, setActiveNav] = useState("home");
  const [panel, setPanel] = useState("");
  const [history, setHistory] = useState(readHistory);
  const [alerts, setAlerts] = useState([]);
  const [scanned, setScanned] = useState(null);
  const [recipient, setRecipient] = useState({ name: "", detail: "" });
  const [entryMode, setEntryMode] = useState("upi");
  const [entryValue, setEntryValue] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [payment, setPayment] = useState(null);
  const [paymentError, setPaymentError] = useState("");
  const [detailsPayment, setDetailsPayment] = useState(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);
  const paymentBusy = useRef(false);
  const toastTimer = useRef(null);
  const paymentAudioContext = useRef(null);
  const demoSoundSequence = useRef(0);
  const playedDemoSounds = useRef(new Set());

  const notify = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }, []);

  const onScanned = useCallback((value) => setScanned(value), []);
  const scanner = useQrScanner(screen === "scanner", onScanned);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ history: history.slice(0, 80) }));
    } catch { /* storage can be disabled by the browser */ }
  }, [history]);

  useEffect(() => {
    void preloadSuccessAudio();
    const onInstall = (event) => { event.preventDefault(); setInstallPrompt(event); document.getElementById("installBtn")?.classList.remove("hidden"); };
    window.addEventListener("beforeinstallprompt", onInstall);
    if ("serviceWorker" in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register("/service-worker.js").then((registration) => {
        registration.update().catch(() => {});
      }).catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      clearTimeout(toastTimer.current);
      const context = paymentAudioContext.current;
      if (context && context.state !== "closed") context.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    document.body.classList.add("icon-fallback");
    let active = true;
    document.fonts?.load?.('16px "Material Symbols Rounded"').then((faces) => {
      if (active && faces.length) document.body.classList.remove("icon-fallback");
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const goHome = () => { setScreen("home"); setPanel(""); setActiveNav("home"); setDetailsPayment(null); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openPayment = (payee, presetAmount = null) => {
    setRecipient(payee);
    setAmount(presetAmount ? String(presetAmount) : "");
    setMessage("");
    setPaymentError("");
    setPayment(null);
    setPanel("");
    setScreen("pay");
  };

  const startPayment = async () => {
    if (paymentBusy.current) return;
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10_000_000) { notify("Enter an amount between ₹0.01 and ₹1 crore"); return; }
    paymentBusy.current = true;
    const soundKey = `demo-preview-${++demoSoundSequence.current}`;
    let soundContext = null;
    let audioUnlockPromise = null;
    let audioBufferPromise = Promise.resolve(null);
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        if (!paymentAudioContext.current || paymentAudioContext.current.state === "closed") {
          paymentAudioContext.current = new AudioContextClass();
        }
        soundContext = paymentAudioContext.current;
        audioUnlockPromise = soundContext.state === "suspended" ? soundContext.resume() : Promise.resolve();
        audioUnlockPromise.catch((error) => console.warn("Could not unlock supplied payment audio", error));
        audioBufferPromise = loadSuccessAudioBuffer(soundContext);
      }
    } catch {
      soundContext = paymentAudioContext.current;
    }
    setScreen("loading");
    try {
      const response = await fetch("/api/payment/pay", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ party: recipient.name, amount: parsedAmount, detail: recipient.detail, source: recipient.source, message })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Payment preview is unavailable");
      if (result.mode !== "mock" || result.status !== "simulated" || result.processed !== false) throw new Error("Unrecognized payment state");
      const confirmed = result.payment;
      if (!confirmed || typeof confirmed.party !== "string" || Number(confirmed.amount) !== parsedAmount || typeof confirmed.recordedAt !== "string" || !confirmed.previewId || confirmed.party !== (recipient.name || "") || confirmed.detail !== (recipient.detail || "")) {
        throw new Error("The demo service did not return complete confirmation details");
      }
      const now = new Date(confirmed.recordedAt);
      if (!Number.isFinite(now.getTime())) throw new Error("The demo service returned an invalid confirmation time");
      const audioDidPlay = await playSuccessSound(soundContext, soundKey, playedDemoSounds.current, audioUnlockPromise, audioBufferPromise);
      if (audioDidPlay) await new Promise((resolve) => setTimeout(resolve, 1000));
      const record = {
        previewId: confirmed.previewId || "",
        party: confirmed.party,
        amount: Number(confirmed.amount),
        detail: confirmed.detail || "",
        source: confirmed.source || "",
        time: `Today ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
        fullDate: formatDate(now), type: "Demo preview · not paid", verified: false
      };
      setHistory((current) => [record, ...current].slice(0, 80));
      setAlerts((current) => [`DEMO: ₹${parsedAmount} preview for ${record.party}. No money moved.`, ...current].slice(0, 40));
      setPayment(record);
      setScreen("result");
    } catch (error) {
      setPaymentError(error.message || "Demo service unavailable. No payment was processed.");
      setScreen("failure");
    } finally {
      paymentBusy.current = false;
    }
  };

  const retryPayment = () => {
    setPaymentError("");
    void startPayment();
  };

  const proceedToDemoPin = () => {
    if (paymentBusy.current) return;
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10_000_000) { notify("Enter an amount between ₹0.01 and ₹1 crore"); return; }
    setScreen("pin");
  };

  const beginManualEntry = (mode) => { setEntryMode(mode); setEntryValue(""); setScreen("entry"); };
  const continueManualEntry = () => {
    const value = entryValue.trim();
    if (entryMode === "mobile") {
      const digits = value.replace(/\D/g, "");
      if (!/^[6-9]\d{9}$/.test(digits)) { notify("Enter a valid 10-digit Indian mobile number"); return; }
      openPayment({ name: "Mobile number · unverified", detail: `+91 •••••• ${digits.slice(-4)}`, source: "mobile" });
    } else {
      if (!/^[a-z0-9._-]{2,}@[a-z0-9.-]{2,}$/i.test(value)) { notify("Enter a valid UPI ID"); return; }
      openPayment({ name: "", detail: value, source: "manual" });
    }
  };

  const handleAction = async (action) => {
    switch (action) {
      case "open-scanner": setScanned(null); setScreen("scanner"); setPanel(""); break;
      case "transfer-mobile": beginManualEntry("mobile"); break;
      case "transfer-bank": beginManualEntry("upi"); break;
      case "pay-scanned": if (scanned) openPayment(scanned, scanned.amount); break;
      case "demo-info": notify("Demo only. No real bank or UPI payment is connected."); break;
      case "help": notify("PayFlow cannot verify recipients or send payments in demo mode."); break;
      case "profile": notify("No user profile or payment account is connected in this demo."); break;
      case "wallet": notify("No wallet account is connected in this demo."); break;
      case "check-balance": notify("No bank account is connected in this demo."); break;
      case "install-app": if (installPrompt) { installPrompt.prompt(); setInstallPrompt(null); } break;
      case "split-expense": notify("Expense splitting is not connected in this demo."); break;
      case "refer": notify("Invites are not connected in this demo."); break;
      default: notify("This service is not connected in the PayFlow demo.");
    }
  };

  const handleNav = (tab) => {
    if (tab === "home") { goHome(); return; }
    setActiveNav(tab);
    setPanel(tab);
  };

  const shareReceipt = async () => {
    if (!payment) return;
    const verified = payment.verified === true;
    const displayName = payment.party || (payment.source === "qr" ? "Name not included in QR" : "Recipient name unavailable");
    const detailLabel = payment.source === "qr" ? "UPI ID" : "Recipient detail";
    const text = [verified ? "PAYFLOW PAYMENT RECEIPT" : "PAYFLOW DEMO PREVIEW — NOT A PAYMENT OR PROOF OF PAYMENT", `To: ${displayName}`, `${detailLabel}: ${payment.detail || "Not available · unverified"}`, `Amount: ₹${payment.amount}`, `Status: ${verified ? "Verified by payment provider" : "Not processed · demo"}`, `Date: ${payment.fullDate}`, `Transaction ID: ${verified ? (payment.transactionId || "Not provided by provider") : "None · no payment processed"}`, `UPI reference: ${verified ? (payment.upiReference || "Not provided by provider") : "None · no payment processed"}`].join("\n");

    const receiptFile = createReceiptImage(payment, text, verified);
    if (navigator.share) {
      try {
        if (receiptFile && navigator.canShare?.({ files: [receiptFile] })) {
          await navigator.share({ title: verified ? "PayFlow payment receipt" : "PayFlow demo preview", text, files: [receiptFile] });
        } else {
          await navigator.share({ title: verified ? "PayFlow payment receipt" : "PayFlow demo preview", text });
        }
        return;
      } catch (error) { if (error.name === "AbortError") return; }
    }

    if (receiptFile) {
      const url = URL.createObjectURL(receiptFile);
      const link = document.createElement("a"); link.href = url; link.download = verified ? "payflow-receipt.png" : "payflow-demo-preview.png"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(verified ? "Receipt image downloaded" : "Demo preview downloaded · not a payment receipt");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      notify("Receipt text copied");
    } catch {
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = verified ? "payflow-receipt.txt" : "payflow-demo-preview.txt"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Receipt text downloaded");
    }
  };

  const continueFromScanner = async (value) => {
    setScanned(null);
    if (!value) { notify("Pehle valid UPI QR scan karein"); return; }
    setScanned(value);
  };
  const rescan = () => { setScanned(null); scanner.rescan(); };

  const filteredServices = SERVICES.filter((service) => service.toLowerCase().includes(query.toLowerCase()));

  return <>
    <Home history={history} onAction={handleAction} activeNav={activeNav} onNav={handleNav} />
    {screen === "scanner" && <Scanner scanner={scanner} scanned={scanned} onClose={goHome} onFile={continueFromScanner} onPay={() => handleAction("pay-scanned")} onRescan={rescan} />}
    {screen === "entry" && <RecipientEntry mode={entryMode} value={entryValue} setValue={setEntryValue} onBack={goHome} onContinue={continueManualEntry} />}
    {screen === "pay" && <PayScreen recipient={recipient} amount={amount} setAmount={setAmount} message={message} setMessage={setMessage} onBack={goHome} onSubmit={proceedToDemoPin} />}
    {screen === "pin" && <DemoPinScreen recipient={recipient} amount={amount} onBack={() => setScreen("pay")} onContinue={startPayment} />}
    {screen === "loading" && <section className="payment-loading" role="status" aria-live="polite"><div className="loading-ring" /><h3>Processing payment...</h3><p>Demo simulation in progress. No money will be transferred.</p></section>}
    {screen === "failure" && <PaymentFailure message={paymentError} onRetry={retryPayment} onBack={() => setScreen("pay")} />}
    {screen === "result" && <PaymentResult payment={payment} onDone={goHome} onDetails={() => setDetailsPayment(payment)} onShare={shareReceipt} onSplit={() => handleAction("split-expense")} />}
    {screen === "home" && panel && <section className="panel" aria-label={`${panel} panel`}>
      <div className="panel-head"><h3>{panel === "search" ? "Search Services" : panel === "alerts" ? "Alerts" : "Transaction History"}</h3><button className="circle-btn action" onClick={() => { setPanel(""); setActiveNav("home"); }}>×</button></div>
      {panel === "search" && <><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search service..." /><div className="result-list">{filteredServices.map((service) => <button className="result-item action" key={service} onClick={() => handleAction(service)}>{service}</button>)}</div></>}
      {panel === "alerts" && <ul className="list">{alerts.length ? alerts.map((alert, index) => <li key={`${index}-${alert}`}><strong>Alert {index + 1}</strong><br /><small>{alert}</small></li>) : <li><small>No alerts yet</small></li>}</ul>}
      {panel === "history" && <HistoryList groups={[["All previews", history]]} />}
    </section>}
    <DetailsDialog payment={detailsPayment} onClose={() => setDetailsPayment(null)} />
    {toast && <div className="toast" role="status">{toast}</div>}
  </>;
}

export default App;
