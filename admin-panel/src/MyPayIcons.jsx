import React from "react";

export function QrScanSvg({ size = 24, color = "#ffffff" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 8V4h4M16 4h4v4M4 16v4h4M16 20h4v-4" />
      <rect x="7" y="7" width="4" height="4" strokeWidth="1.6" />
      <rect x="13" y="7" width="4" height="4" strokeWidth="1.6" />
      <rect x="7" y="13" width="4" height="4" strokeWidth="1.6" />
      <rect x="13.5" y="13.5" width="3.5" height="3.5" fill={color} stroke="none" />
    </svg>
  );
}

export function BannerSparklesSvg() {
  return (
    <svg className="mypay-sparkles" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M18 2 Q18 10 26 10 Q18 10 18 18 Q18 10 10 10 Q18 10 18 2Z" fill="#8EF4FF" />
      <path d="M7 13 Q7 17 11 17 Q7 17 7 21 Q7 17 3 17 Q7 17 7 13Z" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}

export function CreditScoreGaugeSvg() {
  return (
    <svg className="mypay-gauge" width="164" height="108" viewBox="0 0 170 112" aria-hidden="true">
      <defs>
        <linearGradient id="mypayChrome" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#D6DEE8" />
          <stop offset="65%" stopColor="#7B8796" />
          <stop offset="100%" stopColor="#F3F7FB" />
        </linearGradient>
      </defs>
      <path d="M 14 96 A 70 70 0 0 1 156 96" fill="none" stroke="url(#mypayChrome)" strokeWidth="26" />
      <path d="M 22 93 A 62 62 0 0 1 42 48" fill="none" stroke="#EA2C20" strokeWidth="18" />
      <path d="M 43 47 A 62 62 0 0 1 84 31" fill="none" stroke="#FFB01F" strokeWidth="18" />
      <path d="M 86 31 A 62 62 0 0 1 127 47" fill="none" stroke="#9EE43E" strokeWidth="18" />
      <path d="M 128 48 A 62 62 0 0 1 148 93" fill="none" stroke="#22A64E" strokeWidth="18" />
      <polygon points="81,90 132,48 88,97" fill="#102344" />
      <circle cx="85" cy="94" r="7.5" fill="#0F1E3A" />
      <circle cx="85" cy="94" r="5" fill="#DCE6F2" />
    </svg>
  );
}

export function TransferMobileSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
      <rect x="8" y="5" width="21" height="27" rx="5" fill="#B591F5" />
      <rect x="6" y="3.5" width="21" height="27" rx="5" fill="#F5EDFF" />
      <rect x="8.5" y="7" width="16" height="19.5" rx="2.5" fill="#DFC8FF" />
      <path d="M14 13c0 4 3.5 7 7 7l1.3-2-2-1.4c-1.1.5-2.4-.5-2.7-1.7l1.6-1.3-1.4-1.8z" fill="#6014C9" />
    </svg>
  );
}

export function TransferBankSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
      <polygon points="18,4 32,12 4,12" fill="#F5EDFF" />
      <rect x="5" y="12" width="26" height="3.2" rx="1" fill="#B591F5" />
      <rect x="8" y="16" width="3.8" height="11" rx="1" fill="#F5EDFF" />
      <rect x="16" y="16" width="3.8" height="11" rx="1" fill="#F5EDFF" />
      <rect x="24" y="16" width="3.8" height="11" rx="1" fill="#F5EDFF" />
      <rect x="5.5" y="27" width="25" height="2.6" rx="1" fill="#B591F5" />
      <rect x="3.5" y="29.5" width="29" height="3" rx="1" fill="#F5EDFF" />
    </svg>
  );
}

export function TransferWalletSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
      <g transform="translate(16,10) rotate(-8)">
        <rect x="-8" y="-5" width="16" height="10" rx="2" fill="#B591F5" />
        <text x="-2" y="2" fontSize="7" fontWeight="800" fill="#6014C9">₹</text>
      </g>
      <rect x="5" y="11" width="24" height="19.5" rx="4.5" fill="#F5EDFF" />
      <rect x="20" y="16.5" width="11" height="8" rx="4" fill="#B591F5" />
      <circle cx="24" cy="20.5" r="1.7" fill="#6014C9" />
    </svg>
  );
}

export function TransferBalanceSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
      <rect x="8" y="5.5" width="21" height="25.5" rx="5.5" fill="#B591F5" />
      <rect x="6.5" y="4" width="21" height="25.5" rx="5.5" fill="#F5EDFF" />
      <rect x="9.5" y="8" width="15" height="17.5" rx="3" fill="#E3CEFF" />
      <text x="17" y="21.5" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#6014C9">₹</text>
    </svg>
  );
}

export function OfferPercentSvg() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#18B86B" />
      <text x="12" y="16" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">%</text>
    </svg>
  );
}

export function OfferMutualFundSvg() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="6" width="15" height="9" rx="2" fill="#14B86A" transform="rotate(-10 10 10)" />
      <rect x="6" y="9" width="15" height="9" rx="2" fill="#34DF8A" transform="rotate(6 13 13)" />
    </svg>
  );
}

export function BillMobileSvg() {
  return (
    <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
      <rect x="10.5" y="5" width="21" height="34" rx="4" fill="#7CA7D9" />
      <rect x="12.5" y="4.5" width="20.5" height="34" rx="4" fill="#3B82D6" />
      <rect x="14.5" y="8" width="16.5" height="26" rx="2" fill="#173D6E" />
      <polygon points="24,13 18.5,22 22.5,22 20.5,30 26.5,20.5 22.5,20.5" fill="#FFB020" />
    </svg>
  );
}

export function BillTuitionSvg() {
  return (
    <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
      <rect x="4.5" y="11" width="35" height="24" rx="3" fill="#FF6D2D" />
      <rect x="6.5" y="9" width="15" height="23.5" rx="1.5" fill="#F9FAFB" />
      <rect x="22.5" y="9" width="15" height="23.5" rx="1.5" fill="#E6E9EF" />
      <g transform="translate(31,19) rotate(24)">
        <rect x="-2.8" y="-12" width="5.6" height="24" rx="2" fill="#E53935" />
        <rect x="-2.8" y="-10" width="5.6" height="4" rx="1" fill="#fff" />
      </g>
    </svg>
  );
}

export function BillElectricitySvg() {
  return (
    <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="16" r="11" fill="#FF981F" />
      <path d="M18 16a4 4 0 0 0 8 0" fill="none" stroke="#fff" strokeWidth="2.4" />
      <rect x="16.5" y="25.5" width="11" height="2.4" rx="1" fill="#B0BEC5" />
      <rect x="16.5" y="28.5" width="11" height="2.4" rx="1" fill="#90A4AE" />
      <rect x="16.5" y="31.5" width="11" height="2.4" rx="1" fill="#B0BEC5" />
      <rect x="18.5" y="34.5" width="7" height="3.5" rx="1.5" fill="#607D8B" />
    </svg>
  );
}

export function BillLoanSvg() {
  return (
    <svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true">
      <ellipse cx="18" cy="25" rx="12" ry="12" fill="#B86B1B" />
      <polygon points="13,6 23,6 20,14 16,14" fill="#E6993E" />
      <rect x="20" y="19" width="19" height="18" rx="2.5" fill="#fff" />
      <rect x="20" y="19" width="19" height="5" rx="2" fill="#2196F3" />
      <text x="29.5" y="33" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1A1A1A">31</text>
    </svg>
  );
}

export function SimCardSvg() {
  return (
    <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true">
      <polygon points="6,0 22,0 22,26 0,26 0,6" fill="#E5281C" />
      <rect x="5" y="11" width="12" height="10" rx="1.5" fill="#FFCA62" />
    </svg>
  );
}

export function BankEmblemSvg() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#1967D2" />
      <circle cx="12" cy="12" r="3" fill="#fff" />
      <rect x="10.8" y="12" width="2.4" height="10.5" fill="#fff" />
    </svg>
  );
}

export function UpiWordmarkSvg() {
  return (
    <span className="upi-wordmark" aria-hidden="true">
      <strong>UPI</strong>
      <svg width="20" height="20" viewBox="0 0 24 24">
        <polygon points="4,4 14,12 4,20" fill="#E66C1C" />
        <polygon points="10,4 20,12 10,20" fill="#158A43" />
      </svg>
    </span>
  );
}
