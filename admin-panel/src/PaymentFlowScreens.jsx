import React, { useEffect, useState } from "react";
import { BankEmblemSvg, UpiWordmarkSvg } from "./MyPayIcons.jsx";

export function AccountSelectionSheet({ amount, onClose, onPay, onAction }) {
  const [selected, setSelected] = useState(0);
  const displayAmount = amount || "0";

  return (
    <div className="acct-sheet-backdrop" role="dialog" aria-modal="true" aria-label="Select payment account">
      <div className="acct-sheet-wrap">
        <button type="button" className="acct-close-btn action" onClick={onClose} aria-label="Close account selection">
          ×
        </button>
        <div className="acct-sheet">
          <div className="acct-sheet-header">
            <span>Total Payable</span>
            <strong>₹{displayAmount}</strong>
          </div>
          <div className="acct-divider" />
          <div className="acct-subhead">Recommended</div>
          <button type="button" className="acct-bank-row action" onClick={() => setSelected(0)}>
            <span className="acct-bank-logo"><BankEmblemSvg /></span>
            <span className="acct-bank-info">
              <strong>Aman Thakur</strong>
              <small>•••• 4235 <span className="acct-upi-pill">UPI</span></small>
            </span>
            <span className="acct-row-amt">₹{displayAmount}</span>
            <span className={`acct-check ${selected === 0 ? "is-selected" : ""}`} aria-hidden="true">
              {selected === 0 && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </span>
          </button>
          <div className="acct-divider" />
          <div className="acct-subhead">Add Payment Method</div>
          <button type="button" className="acct-method-row action" onClick={() => onAction?.("add-bank")}>
            <span>Add Bank Account</span>
            <span className="acct-chev">›</span>
          </button>
          <button type="button" className="acct-method-row action" onClick={() => onAction?.("credit-line")}>
            <span>Add credit line on UPI</span>
            <span className="acct-chev">›</span>
          </button>
          <div className="acct-divider" />
          <div className="acct-pay-wrap">
            <button type="button" className="acct-pay-btn action" onClick={onPay}>
              Pay ₹{displayAmount}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const REQUIRED_UPI_PIN = "662005";

export function UpiPinScreen({ recipientName, amount, onVerified, onNotify }) {
  const [pin, setPin] = useState("");

  const pushDigit = (digit) => {
    setPin((prev) => (prev.length >= 6 ? prev : prev + digit));
  };

  const popDigit = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const submitPin = () => {
    if (pin.length < 6) {
      onNotify?.("Please enter 6-digit UPI PIN");
      return;
    }
    if (pin !== REQUIRED_UPI_PIN) {
      setPin("");
      onNotify?.("Incorrect UPI PIN. Please enter 662005.");
      return;
    }
    onVerified();
  };

  return (
    <section className="upi-pin-screen" aria-label="Enter 6-digit UPI PIN">
      <header className="upi-pin-header">
        <div>
          <span className="upi-pin-bank">Union Bank Of India</span>
          <strong className="upi-pin-acct">XXXX4235</strong>
        </div>
        <UpiWordmarkSvg />
      </header>
      <div className="upi-pin-subbar">
        <span>To: {recipientName || "UPI Recipient"}</span>
        <strong>₹{amount}</strong>
      </div>
      <div className="upi-pin-center">
        <h3>ENTER 6-DIGIT UPI PIN</h3>
        <div className="upi-pin-slots" aria-label={`${pin.length} of 6 digits entered`}>
          {[0, 1, 2, 3, 4, 5].map((index) => {
            const filled = index < pin.length;
            const active = index === pin.length;
            return (
              <span key={index} className={`upi-pin-slot ${active ? "is-active" : ""} ${filled ? "is-filled" : ""}`}>
                {filled ? <i /> : null}
              </span>
            );
          })}
        </div>
        <div className="upi-pin-warning">
          <span className="upi-warn-badge">!</span>
          <p>UPI PIN will keep your account secure from unauthorized access. Do not share this PIN with anyone.</p>
        </div>
      </div>
      <div className="upi-pin-keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
          <button key={digit} type="button" className="upi-key action" onClick={() => pushDigit(digit)}>
            {digit}
          </button>
        ))}
        <button type="button" className="upi-key action" onClick={popDigit} aria-label="Backspace">
          <svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true">
            <path d="M9 0h17a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9L0 10z" fill="#0E2166" />
            <path d="M14 6l6 8M20 6l-6 8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="upi-key action" onClick={() => pushDigit("0")}>0</button>
        <button type="button" className="upi-key action" onClick={submitPin} aria-label="Submit UPI PIN">
          <span className="upi-submit-circle">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </span>
        </button>
      </div>
    </section>
  );
}

export function ProcessingPaymentScreen({ amount }) {
  const [phaseTwo, setPhaseTwo] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setPhaseTwo(true), 1100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="mypay-processing-screen" role="status" aria-live="polite">
      <div className="mypay-processing-center">
        <div className="mypay-pill-loader" aria-hidden="true">
          <span className="mypay-pill-dot" />
        </div>
        <h3>{phaseTwo ? `Processing payment of ₹${amount}` : "Connecting Securely"}</h3>
      </div>
      <p className={`mypay-processing-footer ${phaseTwo ? "is-visible" : ""}`}>
        Please do not press back or close the app
      </p>
    </section>
  );
}
