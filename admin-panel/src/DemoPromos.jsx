import React from "react";

export function FictionalAvatarSvg() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" className="fictional-avatar-svg">
      <rect width="80" height="80" fill="#2f323d" />
      <circle cx="40" cy="30" r="14" fill="#d8b49a" />
      <path d="M26 28c0-9 6-15 14-15s14 6 14 15c-2-5-7-8-14-8s-12 3-14 8Z" fill="#23252e" />
      <path d="M16 74c2-15 12-23 24-23s22 8 24 23Z" fill="#7c56a8" />
    </svg>
  );
}

export function CashbackBannerCard({ onSelect }) {
  return (
    <button type="button" className="cashback-banner action" onClick={onSelect}>
      <svg className="cashback-confetti" viewBox="0 0 360 96" aria-hidden="true">
        <path d="M46 4c2 18 12 30 30 34" fill="none" stroke="#36e2d6" strokeWidth="4" strokeLinecap="round" />
        <rect x="18" y="24" width="8" height="3" rx="1.5" transform="rotate(-18 18 24)" fill="#8b5cf6" />
        <rect x="64" y="76" width="8" height="3" rx="1.5" transform="rotate(65 64 76)" fill="#f97316" />
        <rect x="108" y="8" width="9" height="3.5" rx="1.5" transform="rotate(15 108 8)" fill="#ef4444" />
        <rect x="150" y="78" width="8" height="3" rx="1.5" transform="rotate(-12 150 78)" fill="#f97316" />
        <rect x="256" y="14" width="8" height="3" rx="1.5" transform="rotate(10 256 14)" fill="#ef4444" />
        <rect x="272" y="34" width="7" height="3" rx="1.5" transform="rotate(-22 272 34)" fill="#ec4899" />
        <rect x="330" y="18" width="8" height="3" rx="1.5" transform="rotate(-35 330 18)" fill="#3b82f6" />
        <rect x="336" y="46" width="8" height="3" rx="1.5" transform="rotate(-15 336 46)" fill="#f59e0b" />
        <circle cx="290" cy="12" r="2.2" fill="#22c55e" />
        <circle cx="314" cy="70" r="2.2" fill="#8b5cf6" />
      </svg>
      <span className="cashback-copy">
        <strong className="cashback-title">
          You&apos;ve won cashback!
          <span className="cashback-arrow" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M3.5 8h8.5M8.5 4.5 12 8l-3.5 3.5" />
            </svg>
          </span>
        </strong>
        <small>Claim your reward before expiry</small>
      </span>
      <svg className="cashback-gift" viewBox="0 0 88 70" aria-hidden="true">
        <rect x="14" y="22" width="56" height="40" rx="6" fill="#21b89a" />
        <rect x="14" y="18" width="54" height="39" rx="6" fill="#77ebd1" />
        <rect x="38" y="18" width="8" height="39" fill="#eb3b8e" />
        <rect x="14" y="34" width="54" height="7" fill="#eb3b8e" />
        <path d="M42 20c-8-12-20-10-18-2 2 6 12 6 18 2Zm0 0c8-12 20-10 18-2-2 6-12 6-18 2Z" fill="#ff5ca8" />
        <circle cx="42" cy="20" r="4" fill="#d82579" />
      </svg>
    </button>
  );
}

export function PromoAdCard({ onRedeem }) {
  return (
    <article className="promo-ad-card" aria-label="Demo promotional offer">
      <div className="promo-ad-top">
        <span className="promo-ad-badge">Ad</span>
        <strong className="promo-ad-brand">PureLab</strong>
      </div>
      <div className="promo-ad-body">
        <h4>High Performance Skincare</h4>
        <p>Grab your DEMO COUPON from PayFlow Reward Section</p>
        <button type="button" className="promo-redeem-btn action" onClick={onRedeem}>
          CLICK TO REDEEM
        </button>
      </div>
      <svg className="promo-ad-art" viewBox="0 0 360 88" aria-hidden="true">
        {/* Lab beaker */}
        <path d="M36 46h48l-4 42H40Z" fill="#eceff3" stroke="#9aa2af" strokeWidth="2" />
        <rect x="33" y="42" width="54" height="6" rx="2" fill="#d9dfe8" />
        {/* Skincare tube */}
        <g transform="rotate(6 144 62)">
          <rect x="122" y="24" width="44" height="64" rx="4" fill="#f7f8fa" stroke="#b6becb" strokeWidth="1.8" />
          <rect x="129" y="34" width="30" height="3" fill="#22262e" />
          <rect x="129" y="41" width="22" height="2" fill="#8b93a1" />
        </g>
        {/* Erlenmeyer flask */}
        <path d="M196 14h24v16l18 58h-60l18-58Z" fill="#f1f4f8" stroke="#9ea6b4" strokeWidth="2" />
        <rect x="198" y="34" width="20" height="54" fill="#23252c" rx="2" />
        {/* Dropper bottle */}
        <rect x="274" y="26" width="22" height="16" rx="2" fill="#d3d8e2" />
        <path d="M262 42h46l6 46h-58Z" fill="#eef1f6" stroke="#a2aab7" strokeWidth="2" />
      </svg>
    </article>
  );
}
