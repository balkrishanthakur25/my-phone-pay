import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useQrScanner from "./useQrScanner.js";
import { verifyVpa } from "./vpaVerification.js";
import { UNAVAILABLE_RECIPIENT_NAME, getRecipientDisplayInfo, getRecipientDisplayName } from "./recipientDisplay.js";
import { createReceiptImage } from "./receipt.js";
import { CashbackBannerCard, FictionalAvatarSvg, PromoAdCard } from "./DemoPromos.jsx";
import { getDemoOutcomeScreen, validateDemoResponse } from "./soundbox.js";
import {
  BannerSparklesSvg, BillElectricitySvg, BillLoanSvg, BillMobileSvg, BillTuitionSvg,
  CreditScoreGaugeSvg, OfferMutualFundSvg, OfferPercentSvg, QrScanSvg, SimCardSvg,
  TransferBalanceSvg, TransferBankSvg, TransferMobileSvg, TransferWalletSvg
} from "./MyPayIcons.jsx";
import { AccountSelectionSheet, ProcessingPaymentScreen, UpiPinScreen } from "./PaymentFlowScreens.jsx";

const STORAGE_KEY = "pay_demo_state_v1";
const DEMO_SUCCESS_SOUND = "/sounds/demo-payment-success.mp3";
let sharedAudioCtx = null;
let sharedSuccessBuffer = null;
let sharedBufferPromise = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
  return sharedAudioCtx;
}

function preloadSuccessBuffer(ctx) {
  if (sharedSuccessBuffer) return Promise.resolve(sharedSuccessBuffer);
  if (sharedBufferPromise) return sharedBufferPromise;
  sharedBufferPromise = fetch(DEMO_SUCCESS_SOUND)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((arr) => (arr && ctx ? ctx.decodeAudioData(arr) : null))
    .then((buf) => {
      if (buf) sharedSuccessBuffer = buf;
      return buf;
    })
    .catch(() => null);
  return sharedBufferPromise;
}

function unlockDemoSuccessSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    // Silent 1-sample buffer unlock: impossible to emit sound before PaymentResult.
    const silent = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = silent;
    src.connect(ctx.destination);
    src.start(0);
    void preloadSuccessBuffer(ctx);
  } catch { /* Ignore audio unlock errors */ }
}

async function playDemoSuccessSound() {
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === "suspended") await ctx.resume();
      const buffer = await preloadSuccessBuffer(ctx);
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
        return;
      }
    } catch { /* Fall back to HTMLAudio below */ }
  }
  if (typeof Audio !== "function") return;
  try {
    const audio = new Audio(DEMO_SUCCESS_SOUND);
    audio.volume = 1;
    await audio.play();
  } catch { /* Ignore autoplay errors */ }
}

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
  home: "⌂", imagesmode: "▧", lightbulb: "◉", medical_services: "+", settings: "⚙",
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
      party: getRecipientDisplayName(item.party && item.party !== "UPI recipient" ? item.party : ""),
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

function Home({ history, onAction, activeNav, onNav }) {
  const groups = useMemo(() => {
    const today = history.filter((entry) => entry.time?.toLowerCase().includes("today"));
    const older = history.filter((entry) => !entry.time?.toLowerCase().includes("today"));
    return [["Today", today], ["Older", older]].filter(([, list]) => list.length);
  }, [history]);

  return (
    <main className="app mypay-home" id="appRoot">
      <header className="mypay-hero">
        <div className="mypay-top-bar">
          <button className="mypay-avatar-wrap action" onClick={() => onAction("profile")} aria-label="Profile">
            <span className="mypay-avatar-letter">A</span>
            <span className="mypay-avatar-qr"><QrScanSvg size={8} color="#ffffff" /></span>
          </button>
          <div className="mypay-top-right">
            <button className="mypay-help-btn action" onClick={() => onAction("help")} aria-label="Help">?</button>
            <button className="circle-btn install-btn action hidden" id="installBtn" onClick={() => onAction("install-app")} aria-label="Install app"><Icon>download</Icon></button>
          </div>
        </div>
        <div className="mypay-banner-main">
          <div className="mypay-banner-copy">
            <h1>Unlock daily<br />Credit Score<br />refreshes</h1>
            <button type="button" className="mypay-activate-btn action" onClick={() => onAction("credit-score")}>
              Activate Now
            </button>
          </div>
          <div className="mypay-gauge-wrap">
            <BannerSparklesSvg />
            <CreditScoreGaugeSvg />
          </div>
        </div>
      </header>

      <section className="mypay-section" id="homeSection">
        <div className="mypay-section-head">
          <h2>Money Transfers</h2>
          <button className="mypay-refer-chip action" onClick={() => onAction("refer")}>
            <span className="mypay-refer-coin">₹</span>
            <span>Refer → ₹1200</span>
          </button>
        </div>
        <div className="mypay-transfer-grid">
          <button className="mypay-transfer-item action" onClick={() => onAction("transfer-mobile")}>
            <span className="mypay-offers-tag">Offers</span>
            <span className="mypay-purple-circle"><TransferMobileSvg /></span>
            <small>To Mobile<br />Number</small>
          </button>
          <button className="mypay-transfer-item action" onClick={() => onAction("transfer-bank")}>
            <span className="mypay-purple-circle"><TransferBankSvg /></span>
            <small>To Bank &amp;<br />Self A/c</small>
          </button>
          <button className="mypay-transfer-item action" onClick={() => onAction("wallet")}>
            <span className="mypay-purple-circle"><TransferWalletSvg /></span>
            <small>My Pay<br />Wallet</small>
          </button>
          <button className="mypay-transfer-item action" onClick={() => onAction("check-balance")}>
            <span className="mypay-purple-circle"><TransferBalanceSvg /></span>
            <small>Check<br />Balance</small>
          </button>
        </div>
      </section>

      <div className="mypay-offer-strip">
        <button type="button" className="mypay-offer-chip action" onClick={() => onAction("demo-info")}>
          <OfferPercentSvg />
          <span>Up to ₹100 Cashback on UPI*</span>
        </button>
        <button type="button" className="mypay-offer-chip action" onClick={() => onAction("mutual-loan")}>
          <OfferMutualFundSvg />
          <span>Daily Mutual Fund SIPs</span>
        </button>
      </div>

      <section className="mypay-section">
        <div className="mypay-section-head">
          <h2>Recharge &amp; Bills</h2>
        </div>
        <div className="mypay-bills-grid">
          <button className="mypay-bill-item action" onClick={() => onAction("mobile-recharge")}>
            <span className="mypay-bill-tile"><BillMobileSvg /></span>
            <small>Mobile<br />Recharge</small>
          </button>
          <button className="mypay-bill-item action" onClick={() => onAction("tuition-fees")}>
            <span className="mypay-bill-tile"><BillTuitionSvg /></span>
            <small>Tuition<br />Fees</small>
          </button>
          <button className="mypay-bill-item action" onClick={() => onAction("electricity-bill")}>
            <span className="mypay-bill-tile"><BillElectricitySvg /></span>
            <small>Electricity<br />Bill</small>
          </button>
          <button className="mypay-bill-item action" onClick={() => onAction("loan-repayment")}>
            <span className="mypay-bill-tile"><BillLoanSvg /></span>
            <small>Loan<br />Repayment</small>
          </button>
        </div>
        <div className="mypay-promo-row">
          <button type="button" className="mypay-jio-card action" onClick={() => onAction("jio-sim")}>
            <span>Get Jio SIM delivered – FREE</span>
            <SimCardSvg />
          </button>
          <button type="button" className="mypay-more-card action" onClick={() => onAction("more-recharge")}>
            More →
          </button>
        </div>
      </section>

      <div className="mypay-divider" />
      <section className="mypay-section mypay-loans-section" id="loansSection">
        <div className="mypay-section-head">
          <h2>Loans</h2>
        </div>
      </section>

      <section className="section history" id="historySection">
        <div className="section-head">
          <h2>History</h2>
          <button className="refer-pill action" onClick={() => onAction("open-history")}>View All</button>
        </div>
        <HistoryList groups={groups} />
      </section>

      <nav className="bottom-nav mypay-bottom-nav">
        <button className={`nav-item ${activeNav === "home" ? "active" : ""}`} onClick={() => onNav("home")}><Icon className="nav-glyph">home</Icon><span>Home</span></button>
        <button className={`nav-item ${activeNav === "search" ? "active" : ""}`} onClick={() => onNav("search")}><Icon className="nav-glyph">search</Icon><span>Search</span></button>
        <button className="scan-btn mypay-scan-fab action" onClick={() => onAction("open-scanner")} aria-label="Scan any QR"><QrScanSvg size={26} color="#ffffff" /></button>
        <button className={`nav-item ${activeNav === "alerts" ? "active" : ""}`} onClick={() => onNav("alerts")}><Icon className="nav-glyph">notifications</Icon><span>Alerts</span></button>
        <button className={`nav-item ${activeNav === "history" ? "active" : ""}`} onClick={() => onNav("history")}><Icon className="nav-glyph">history</Icon><span>History</span></button>
      </nav>
    </main>
  );
}

function HistoryList({ groups }) {
  if (!groups.length) return <ul><li className="history-item"><div><strong>No previews yet</strong><br /><small>New previews will appear here</small></div></li></ul>;
  return <ul>{groups.map(([label, list]) => <React.Fragment key={label}><li className="history-group">{label}</li>{list.map((entry, index) => <li className="history-item" key={`${entry.fullDate}-${index}`}><div><strong>{entry.party}</strong><br /><small>{entry.time}</small></div><div><strong>₹{entry.amount}</strong><br /><small>{entry.type}</small></div></li>)}</React.Fragment>)}</ul>;
}

function Scanner({ scanner, onClose, onFile, onSwitchCamera }) {
  const uploadRef = useRef(null);
  const readFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const scanned = await scanner.scanFile(file);
      if (scanned) onFile(scanned);
    } catch {
      /* Scanner status already reports decode errors. */
    }
  };
  return (
    <section className="scanner-screen mypay-scanner" aria-label="QR scanner">
      <div className="mypay-scanner-top">
        <button className="back-btn action" onClick={onClose} aria-label="Close scanner">←</button>
        <div className="mypay-scanner-titles">
          <h3>Scan any QR</h3>
          <small>All UPI QR Codes • Instant Scan &amp; Pay</small>
        </div>
        <button className="mypay-help-btn action" onClick={onSwitchCamera} aria-label="Switch camera">?</button>
      </div>
      <div className="camera-wrap mypay-camera-wrap">
        <video id="scannerVideo" ref={scanner.videoRef} autoPlay muted playsInline aria-label="Live QR scanner camera preview" />
        <div className="scan-box mypay-scan-box" aria-hidden="true">
          <i className="scan-corner top-left" />
          <i className="scan-corner top-right" />
          <i className="scan-corner bottom-left" />
          <i className="scan-corner bottom-right" />
        </div>
      </div>
      <p className="scanner-status">{scanner.status}</p>
      <div className="mypay-scanner-tools">
        <button type="button" className="mypay-scanner-tool action" onClick={() => uploadRef.current?.click()} aria-label="Upload QR">
          <span className="mypay-tool-circle"><Icon>imagesmode</Icon></span>
          <small>Upload QR</small>
        </button>
        <button type="button" className={`mypay-scanner-tool action ${scanner.torchOn ? "is-active" : ""}`} onClick={scanner.toggleTorch} aria-label="Toggle torch">
          <span className="mypay-tool-circle"><Icon>{scanner.torchOn ? "flashlight_off" : "flashlight_on"}</Icon></span>
          <small>Torch</small>
        </button>
      </div>
      <div className="mypay-scanner-promo">
        <span className="mypay-white-pct">%</span>
        <p>Assured cashback up to ₹100 on UPI<br />payments*</p>
      </div>
      <div className="mypay-scanner-footer">MY PAY &nbsp;|&nbsp; UPI</div>
      <input ref={uploadRef} type="file" accept="image/*" hidden onChange={readFile} />
      <canvas ref={scanner.canvasRef} hidden />
    </section>
  );
}

function getRecipientInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function PayScreen({ recipient, amount, setAmount, message, setMessage, onBack, onSubmit, vpaVerification }) {
  const isQrRecipient = recipient.source === "qr";
  const recipientName = typeof recipient.name === "string" ? recipient.name.trim() : "";
  const recipientDetail = typeof recipient.detail === "string" ? recipient.detail.trim() : "";
  const qrAmountIsFixed = recipient.source === "qr" && Number.isFinite(recipient.amount);
  const hasRecipientDetails = Boolean(recipientName || recipientDetail);
  const displayInfo = getRecipientDisplayInfo({
    name: recipientName,
    detail: recipientDetail,
    source: recipient.source,
    vpaVerification
  });
  return <section className="pay-screen" aria-label="Enter payment amount">
    <header className="pay-header"><button className="back-btn action" onClick={onBack}>←</button><h2>Pay</h2><button className="circle-btn action" aria-label="Help"><Icon>help</Icon></button></header>
    <div className="pay-body"><div className="pay-user-card"><div className="pay-avatar">{displayInfo.nameAvailable ? getRecipientInitials(displayInfo.displayName) : "?"}</div><div className="pay-user-meta">
      <small className="recipient-detail-label">{displayInfo.label}</small>
      <h3 className={displayInfo.nameAvailable ? "recipient-name" : "recipient-name is-unavailable"}>{displayInfo.displayName}</h3>
      {!isQrRecipient && !displayInfo.isVerified && <p></p>}
      {isQrRecipient && displayInfo.detail && <small className="payee-detail">{displayInfo.detailLabel}: {displayInfo.detail}</small>}
      {recipient.phone && <small className="payee-detail">Phone: {recipient.phone}</small>}
      {isQrRecipient && !recipientName && recipientDetail && <small className="recipient-missing">{recipient.payeeNameProvided ? "A QR payment-service label was not shown as a payee name." : "This QR does not include a payee name."}</small>}
      {isQrRecipient && !hasRecipientDetails && <strong className="recipient-missing" role="status">Recipient details not available</strong>}
      {isQrRecipient && recipientName && !recipientDetail && <small className="recipient-missing">UPI ID not available. payment cannot continue.</small>}
    </div>
      <div className="pay-input-wrap active"><label htmlFor="payAmountInput">₹ {qrAmountIsFixed ? "QR amount" : "Enter amount"}</label><input id="payAmountInput" autoFocus type="number" inputMode="decimal" min="0.01" max="10000000" step="0.01" value={amount} readOnly={qrAmountIsFixed} onChange={(event) => setAmount(event.target.value)} placeholder="Enter amount" /></div>
      <div className="pay-input-wrap"><label htmlFor="payMessageInput">Add a message (optional)</label><input id="payMessageInput" type="text" maxLength="120" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add a message (optional)" /></div>
    </div></div>
    <div className="pay-actions-footer">
      <button className={`pay-bottom-btn mypay-proceed-btn action ${Number(amount) > 0 && !(isQrRecipient && !recipientDetail) ? "is-ready" : ""}`} onClick={onSubmit} disabled={!Number(amount) || Number(amount) <= 0 || (isQrRecipient && !recipientDetail)}>{isQrRecipient && !recipientDetail ? "UPI ID unavailable" : "Proceed To Pay"}</button>
    </div>
  </section>;
}

function PaymentFailure({ message, onRetry, onBack }) {
  return <section className="payment-failure" role="alert">
    <div className="failure-icon" aria-hidden="true">!</div>
    <span className="demo-pin-badge"></span>
    <h2>Payment not confirmed</h2>
    <p>{message || "The demo service could not confirm this payment."}</p>
    <p className="failure-note"></p>
    <div className="failure-actions"><button className="ghost action" onClick={onBack}>Back</button><button className="primary action" onClick={onRetry}>Try again</button></div>
  </section>;
}

function PaymentOutcome({ outcome, payment, onDone }) {
  const labels = { failed: " payment failed", pending: "payment pending", cancelled: "payment cancelled" };
  return <section className="payment-failure" role="status">
    <span className="demo-pin-badge"></span>
    <h2>{labels[outcome] || "payment not completed"}</h2>
    <p>{outcome === "pending" ? "The service has not confirmed an outcome." : "No payment was completed."}</p>
    {payment?.TransactionId && <p className="failure-note">Transaction ID: {payment.TransactionId}</p>}
    <button className="primary action" onClick={onDone}>Done</button>
  </section>;
}

function RecipientEntry({ mode, value, setValue, onBack, onContinue }) {
  const isMobile = mode === "mobile";
  return <section className="upi-entry-screen"><header className="pay-header"><button className="back-btn action" onClick={onBack}>←</button><h2>{isMobile ? "Enter mobile number" : "Enter UPI ID"}</h2><button className="circle-btn action"><Icon>help</Icon></button></header><div className="upi-entry-body"><p>{isMobile ? "Enter a number for a demo preview. PayFlow cannot look up its owner." : "Enter a UPI ID for a demo preview. PayFlow cannot verify the account owner or send funds."}</p><label htmlFor="recipientInput">{isMobile ? "Mobile number" : "UPI ID"}</label><input id="recipientInput" autoComplete="off" inputMode={isMobile ? "numeric" : "email"} maxLength={isMobile ? 10 : 100} placeholder={isMobile ? "10-digit mobile number" : "name@bank"} value={value} onChange={(event) => setValue(event.target.value)} /><button className="primary action" onClick={onContinue}>Continue</button></div></section>;
}

function PaymentResult({ payment, onDone, onDetails, onShare, onSplit, onPromo }) {
  if (!payment) return null;
  const verified = payment.verified === true;
  const recipientName = getRecipientDisplayName(payment.party);
  const profileImage = verified && typeof payment.profileImage === "string" ? payment.profileImage : "";
  const [imgFailed, setImgFailed] = useState(false);
  const recipientInitials = getRecipientInitials(recipientName || payment.detail);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void playDemoSuccessSound();
    });
    return () => cancelAnimationFrame(raf);
  }, [payment.TransactionId, payment.previewId]);
  const receiverLabel = verified
    ? (payment.maskedMobile || payment.detail || "Recipient verified")
    : (payment.source === "qr"
      ? (payment.detail ? `${payment.detail}` : "Recipient details not available")
      : (payment.detail ? `${payment.detail}` : "Recipient details · not available"));
  return <section className="success-screen" aria-label={verified ? "Verified payment result" : "Payment preview"}>
    <div className="success-main">
      <div className="success-check" aria-label={verified ? "Payment verified successful" : "Payment preview"}><svg viewBox="0 0 48 48" aria-hidden="true"><path d="m13 25 8 8L36 16" /></svg></div>
      <h2>{verified ? "Payment Successful" : "Payment Successful"}</h2>
      <p>{payment.fullDate}</p>
    </div>
    <article className="success-card"><div className="success-recipient-row"><div className="success-avatar">{profileImage && !imgFailed ? <img src={profileImage} alt="" onError={() => setImgFailed(true)} /> : <span>{recipientInitials}</span>}</div><div className="success-recipient-content"><div className="success-user-meta"><h3>{recipientName}</h3><small>{receiverLabel}</small></div>
      <div className="success-money-row"><p className="success-amount">₹{payment.amount}</p><button className="split-expense action" onClick={onSplit}>Split Expense</button></div></div></div>
      <div className="success-actions"><button className="ghost action" onClick={onDetails}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.75h7l4.25 4.3v12.2H7z"/><path d="M14 3.75v4.5h4.25M10 12h5M10 15.5h5"/></svg>View Details</button><button className="ghost action" onClick={onShare}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.4-4.5M8.3 13.2l7.4 4.5"/></svg>Share Receipt</button></div>
    </article>
    {!verified && <CashbackBannerCard onSelect={onPromo} />}
    {!verified && <PromoAdCard onRedeem={onPromo} />}
    <div className="done-footer">
      <button className="done-btn action" onClick={onDone}>Done</button>
      {!verified && <span className="bottom-demo-badge"></span>}
    </div>
  </section>;
}

function DetailsDialog({ payment, onClose }) {
  if (!payment) return null;
  const verified = payment.verified === true;
  const lines = [
    ["Status", verified ? "Verified by payment provider" : payment.outcome === "success" ? "success · simulated only" : `${payment.outcome || "preview"} · no money moved`],
    [payment.source === "qr" && payment.party ?"" : "", getRecipientDisplayName(payment.party)],
    [payment.source === "qr" ? "UPI ID" : "", payment.detail || ""],
    ...(payment.phone || payment.source === "qr" ? [["", payment.phone || ""]] : []),
    ["Amount", `₹${payment.amount}`],
    ...(payment.merchantCode ? [["Merchant code · unverified", payment.merchantCode]] : []),
    ...(payment.merchantId ? [["Merchant ID · unverified", payment.merchantId]] : []),
    ...(payment.transactionId ? [["QR txn ID (tid) · unverified", payment.transactionId]] : []),
    ...(payment.note ? [["QR note · unverified", payment.note]] : []),
    ...(payment.transactionRef ? [["QR reference · unverified", payment.transactionRef]] : []),
    [verified ? "Date and time" : "Preview time", payment.fullDate || "Not available"],
    ...(!verified && payment.TransactionId ? [[" transaction ID", payment.TransactionId]] : []),
    ...(!verified && payment.previewId ? [["Request reference", payment.previewId]] : []),
    ["Payment method", payment.method || "None · no payment processed"],
    ["Transaction ID", verified ? (payment.transactionId || "Not provided by provider") : "None · no payment processed"],
    ["UPI reference", verified ? (payment.upiReference || "Not provided by provider") : "None · no payment processed"],
    ["Sender details", payment.sender || "Not available"]
  ];
  return <div className="details-backdrop" role="presentation" onClick={onClose}><section className="transaction-details" role="dialog" aria-modal="true" aria-labelledby="detailsTitle" onClick={(event) => event.stopPropagation()}><div className="details-head"><h2 id="detailsTitle">Payment details</h2><button className="circle-btn action" onClick={onClose} aria-label="Close details">×</button></div><dl>{lines.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p>PayFlow is running in mode. This record is not proof of payment.</p></section></div>;
}

function App() {
  const [screen, setScreen] = useState("home");
  const [activeNav, setActiveNav] = useState("home");
  const [panel, setPanel] = useState("");
  const [history, setHistory] = useState(readHistory);
  const [alerts, setAlerts] = useState([]);
  const [paymentOutcome, setPaymentOutcome] = useState("");
  const [recipient, setRecipient] = useState({ name: "", detail: "" });
  const [entryMode, setEntryMode] = useState("upi");
  const [entryValue, setEntryValue] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [payment, setPayment] = useState(null);
  const [paymentError, setPaymentError] = useState("");
  const [detailsPayment, setDetailsPayment] = useState(null);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [vpaVerification, setVpaVerification] = useState({ status: "idle", verified: false, registeredName: "", message: "" });
  const paymentBusy = useRef(false);
  const toastTimer = useRef(null);
  const paymentAttemptKey = useRef("");
  const vpaVerifyAbortRef = useRef(null);

  const notify = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ history: history.slice(0, 80) }));
    } catch { /* storage can be disabled by the browser */ }
  }, [history]);

  useEffect(() => {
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
      vpaVerifyAbortRef.current?.abort();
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

  const goHome = () => {
    vpaVerifyAbortRef.current?.abort();
    setVpaVerification({ status: "idle", verified: false, registeredName: "", message: "" });
    setScreen("home");
    setPanel("");
    setActiveNav("home");
    setDetailsPayment(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openPayment = (payee, presetAmount = null) => {
    vpaVerifyAbortRef.current?.abort();
    const detail = typeof payee?.detail === "string" ? payee.detail.trim() : "";
    const source = ["qr", "mobile", "manual"].includes(payee?.source) ? payee.source : "";
    setRecipient({
      name: typeof payee?.name === "string" ? payee.name.trim() : "",
      payeeNameProvided: payee?.source === "qr" && payee.payeeNameProvided === true,
      detail,
      phone: typeof payee?.phone === "string" ? payee.phone.trim() : "",
      currency: typeof payee?.currency === "string" ? payee.currency.trim() : "INR",
      source,
      amount: Number.isFinite(payee?.amount) ? payee.amount : null,
      note: typeof payee?.note === "string" ? payee.note : "",
      merchantCode: typeof payee?.merchantCode === "string" ? payee.merchantCode : "",
      merchantId: typeof payee?.merchantId === "string" ? payee.merchantId : "",
      transactionRef: typeof payee?.transactionRef === "string" ? payee.transactionRef : "",
      transactionId: typeof payee?.transactionId === "string" ? payee.transactionId : ""
    });
    setAmount(presetAmount ? String(presetAmount) : "");
    setMessage("");
    setPaymentError("");
    setPayment(null);
    setPaymentOutcome("");
    paymentAttemptKey.current = "";
    setPanel("");
    setScreen("pay");
    setAccountSheetOpen(false);
    if ((source === "qr" || source === "manual") && detail) {
      const controller = new AbortController();
      vpaVerifyAbortRef.current = controller;
      setVpaVerification({ status: "checking", verified: false, registeredName: "", message: "Checking UPI ID verification status…" });
      void verifyVpa(detail, { signal: controller.signal }).then((result) => {
        if (!controller.signal.aborted && result.status !== "cancelled") {
          setVpaVerification(result);
        }
      });
    } else {
      setVpaVerification({ status: "idle", verified: false, registeredName: "", message: "" });
    }
  };

  const onScanned = useCallback((value) => {
    if (value) openPayment(value, value.amount);
  }, [openPayment]);
  const scanner = useQrScanner(screen === "scanner", onScanned);

  const openAccountSheet = () => {
    if (recipient.source === "qr" && !recipient.detail) { notify("UPI ID is missing from this QR. payment cannot continue."); return; }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10_000_000) { notify("Enter an amount between ₹0.01 and ₹1 crore"); return; }
    setAccountSheetOpen(true);
  };

  const startPayment = async () => {
    if (paymentBusy.current) return;
    if (recipient.source === "qr" && !recipient.detail) { notify("UPI ID is missing from this QR. payment cannot continue."); return; }
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10_000_000) { notify("Enter an amount between ₹0.01 and ₹1 crore"); return; }
    paymentBusy.current = true;
    if (!paymentAttemptKey.current) paymentAttemptKey.current = crypto.randomUUID();
    unlockDemoSuccessSound();
    setScreen("loading");
    await new Promise((resolve) => setTimeout(resolve, 2600));
    try {
      const response = await fetch("/api/payment/pay", {
        method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": paymentAttemptKey.current },
        body: JSON.stringify({ party: recipient.name, amount: parsedAmount, detail: recipient.detail, source: recipient.source, message })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Payment preview is unavailable");
      const { payment: confirmed, outcome } = validateDemoResponse(result, { party: recipient.name, detail: recipient.detail, amount: parsedAmount });
      const now = new Date(confirmed.recordedAt);

      const record = {
        previewId: confirmed.previewId || "",
        TransactionId: confirmed.TransactionId,
        outcome,
        party: confirmed.party,
        payeeNameProvided: recipient.source === "qr" && recipient.payeeNameProvided === true,
        amount: Number(confirmed.amount),
        detail: confirmed.detail || "",
        phone: recipient.phone || "",
        currency: recipient.currency || "INR",
        source: confirmed.source || "",
        note: recipient.note || "",
        merchantCode: recipient.merchantCode || "",
        merchantId: recipient.merchantId || "",
        transactionRef: recipient.transactionRef || "",
        transactionId: recipient.transactionId || "",
        time: `Today ${now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`,
        fullDate: formatDate(now), type: ` · ${outcome}`, verified: false
      };
      const historyRecord = { ...record };
      delete historyRecord.note;
      delete historyRecord.merchantCode;
      delete historyRecord.merchantId;
      delete historyRecord.transactionRef;
      delete historyRecord.transactionId;
      delete historyRecord.phone;
      delete historyRecord.currency;
      if (outcome === "success") setHistory((current) => [historyRecord, ...current].slice(0, 80));
      setAlerts((current) => [`₹${parsedAmount} ${outcome} for ${record.party || UNAVAILABLE_RECIPIENT_NAME}. No money moved.`, ...current].slice(0, 40));
      setPayment(record);
      setPaymentOutcome(outcome);
      setScreen(getDemoOutcomeScreen(outcome));
    } catch (error) {
      setPaymentError(error.message || "ervice unavailable. No payment was processed.");
      setScreen("failure");
    } finally {
      paymentBusy.current = false;
    }
  };

  const retryPayment = () => {
    setPaymentError("");
    void startPayment();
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
      case "open-scanner": setScreen("scanner"); setPanel(""); break;
      case "transfer-mobile": beginManualEntry("mobile"); break;
      case "transfer-bank": beginManualEntry("upi"); break;
      case "demo-info": notify("UPI payment is connected."); break;
      case "help": notify("PayFlow cannot verify recipients or send payments in mode."); break;
      case "profile": notify("No user profile or payment account is connected in this."); break;
      case "wallet": notify("No wallet account is connected in this ."); break;
      case "check-balance": notify("No bank account is connected in this."); break;
      case "install-app": if (installPrompt) { installPrompt.prompt(); setInstallPrompt(null); } break;
      case "split-expense": notify("Expense splitting is not connected in this."); break;
      case "refer": notify("Invites are not connected in this."); break;
      default: notify("This service is not connected in the PayFlow .");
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
    const displayName = getRecipientDisplayName(payment.party);
    const detailLabel = payment.source === "qr" ? "UPI ID" : "Recipient details";
    const recipientLabel = payment.source === "qr" && payment.party ? "" : "To";
    const text = [verified ? "PAYFLOW PAYMENT RECEIPT" : "PAYFLOW RESULT — SIMULATED, NOT A REAL PAYMENT", `${recipientLabel}: ${displayName}`, `${detailLabel}: ${payment.detail || ""}`, ...(payment.phone ? [`Phone (): ${payment.phone}`] : []), `Amount: ₹${payment.amount}`, `Status: ${verified ? "Verified by payment provider" : ` ${payment.outcome || "preview"}`}`, `Date: ${payment.fullDate}`, `transaction ID: ${verified ? "Not applicable" : (payment.TransactionId || "Not available")}`, `UPI reference: ${verified ? (payment.upiReference || "Not provided by provider") : "None · no UPI transaction"}`].join("\n");

    const receiptFile = createReceiptImage(payment);
    if (navigator.share) {
      try {
        if (receiptFile && navigator.canShare?.({ files: [receiptFile] })) {
          await navigator.share({ title: verified ? "PayFlow payment receipt" : "PayFlow preview", text, files: [receiptFile] });
        } else {
          await navigator.share({ title: verified ? "PayFlow payment receipt" : "PayFlow preview", text });
        }
        return;
      } catch (error) { if (error.name === "AbortError") return; }
    }

    if (receiptFile) {
      const url = URL.createObjectURL(receiptFile);
      const link = document.createElement("a"); link.href = url; link.download = verified ? "payflow-receipt.png" : "payflow-demo-preview.png"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(verified ? "Receipt image downloaded" : "Preview downloaded · not a payment receipt");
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

  const continueFromScanner = (value) => {
    if (value) openPayment(value, value.amount);
  };

  const filteredServices = SERVICES.filter((service) => service.toLowerCase().includes(query.toLowerCase()));

  return <>
    <Home history={history} onAction={handleAction} activeNav={activeNav} onNav={handleNav} />
    {screen === "scanner" && <Scanner scanner={scanner} onClose={goHome} onFile={continueFromScanner} onSwitchCamera={scanner.switchCamera} />}
    {screen === "entry" && <RecipientEntry mode={entryMode} value={entryValue} setValue={setEntryValue} onBack={goHome} onContinue={continueManualEntry} />}
    {screen === "pay" && <PayScreen recipient={recipient} amount={amount} setAmount={setAmount} message={message} setMessage={setMessage} onBack={goHome} onSubmit={openAccountSheet} vpaVerification={vpaVerification} />}
    {screen === "pay" && accountSheetOpen && (
      <AccountSelectionSheet
        amount={amount}
        onClose={() => setAccountSheetOpen(false)}
        onPay={() => {
          setAccountSheetOpen(false);
          setScreen("pin");
        }}
        onAction={(act) => notify(act === "add-bank" ? "Bank linking is not connected in demo" : "Credit line is not connected in demo")}
      />
    )}
    {screen === "pin" && (
      <UpiPinScreen
        recipientName={getRecipientDisplayName(recipient.name) || recipient.detail}
        amount={amount}
        onVerified={startPayment}
        onNotify={notify}
      />
    )}
    {screen === "loading" && <ProcessingPaymentScreen amount={amount} />}
    {screen === "failure" && <PaymentFailure message={paymentError} onRetry={retryPayment} onBack={() => setScreen("pay")} />}
    {["pending", "cancelled", "failed"].includes(screen) && payment && <PaymentOutcome outcome={paymentOutcome} payment={payment} onDone={goHome} />}
    {screen === "result" && <PaymentResult payment={payment} onDone={goHome} onDetails={() => setDetailsPayment(payment)} onShare={shareReceipt} onSplit={() => handleAction("split-expense")} onPromo={() => notify("promotion preview only. No reward or coupon is active.")} />}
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
