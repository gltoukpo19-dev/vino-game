"use client";

import { useId } from "react";

/**
 * Sablier animé : le sable du haut se vide au fil du temps.
 * `progress` = fraction du temps restant (1 = plein, 0 = vide).
 */
export function Hourglass({ progress, className = "" }: { progress: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const p = Math.max(0, Math.min(1, progress));
  const topH = 28 * p;
  const botH = 28 * (1 - p);
  return (
    <svg viewBox="0 0 60 90" className={className} role="img" aria-label="Sablier">
      <defs>
        <clipPath id={`top-${id}`}>
          <polygon points="14,12 46,12 30,43" />
        </clipPath>
        <clipPath id={`bot-${id}`}>
          <polygon points="30,47 46,78 14,78" />
        </clipPath>
        <linearGradient id={`sand-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#c58b1a" />
        </linearGradient>
      </defs>
      <rect x="6" y="2" width="48" height="6" rx="3" fill="#f5c542" />
      <rect x="6" y="82" width="48" height="6" rx="3" fill="#f5c542" />
      <polygon points="14,12 46,12 30,43 46,78 14,78 30,47" fill="rgba(255,255,255,0.08)" stroke="#f5c542" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="12" y={12 + (28 - topH)} width="36" height={topH} fill={`url(#sand-${id})`} clipPath={`url(#top-${id})`} />
      <rect x="12" y={78 - botH} width="36" height={botH + 1} fill={`url(#sand-${id})`} clipPath={`url(#bot-${id})`} />
      {p > 0 && p < 1 ? (
        <line x1="30" y1="44" x2="30" y2="62" stroke="#ffe08a" strokeWidth="1.8" strokeDasharray="2 3" className="animate-pulse" />
      ) : null}
    </svg>
  );
}
