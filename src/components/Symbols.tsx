import type { ReactNode } from "react";

/** Symboles bibliques utilisés comme avatars (SVG, 64x64). */
function starPoints(cx: number, cy: number, R: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return pts.join(" ");
}

const SHAPES: Record<string, ReactNode> = {
  bible: (
    <>
      <rect x="13" y="9" width="38" height="48" rx="4" fill="#1e3a8a" />
      <rect x="13" y="9" width="6" height="48" rx="2" fill="#0a1433" />
      <rect x="22" y="14" width="27" height="38" rx="2" fill="#2b4fb8" opacity="0.6" />
      <rect x="30" y="19" width="4" height="22" rx="1" fill="#f5c542" />
      <rect x="24" y="25" width="16" height="4" rx="1" fill="#f5c542" />
    </>
  ),
  dove: (
    <>
      <path d="M20 36 Q8 14 30 20 Z" fill="#cbd5e1" />
      <ellipse cx="32" cy="37" rx="17" ry="10" fill="#ffffff" />
      <circle cx="47" cy="27" r="6.5" fill="#ffffff" />
      <polygon points="52,25 60,27.5 52,30" fill="#f5c542" />
      <circle cx="49" cy="25.5" r="1.4" fill="#0a1433" />
      <path d="M26 44 L24 52 M32 45 L32 53" stroke="#f5c542" strokeWidth="2" />
    </>
  ),
  cross: (
    <>
      <rect x="27" y="7" width="10" height="50" rx="2.5" fill="#f5c542" />
      <rect x="15" y="19" width="34" height="10" rx="2.5" fill="#f5c542" />
      <rect x="27" y="7" width="3" height="50" fill="#fff3c4" opacity="0.6" />
    </>
  ),
  crown: (
    <>
      <path d="M9 44 L13 18 L24 32 L32 14 L40 32 L51 18 L55 44 Z" fill="#f5c542" stroke="#b7791f" strokeWidth="1.5" />
      <rect x="9" y="44" width="46" height="8" rx="2" fill="#f5c542" stroke="#b7791f" strokeWidth="1.5" />
      <circle cx="32" cy="17" r="3.2" fill="#1e4fd8" />
      <circle cx="13" cy="18" r="2.6" fill="#e11d48" />
      <circle cx="51" cy="18" r="2.6" fill="#e11d48" />
      <circle cx="32" cy="48" r="2.4" fill="#1e4fd8" />
    </>
  ),
  harp: (
    <>
      <path d="M16 54 C16 22 38 8 52 14" stroke="#f5c542" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M22 50 L24 26 M28 48 L30 22 M34 46 L36 20 M40 44 L41 22 M46 40 L46 24" stroke="#ffffff" strokeWidth="1.3" opacity="0.9" />
      <rect x="14" y="52" width="38" height="5" rx="2" fill="#f5c542" />
    </>
  ),
  lamp: (
    <>
      <path d="M46 36 Q58 33 52 46 Q48 52 42 44" stroke="#f5c542" strokeWidth="3" fill="none" />
      <ellipse cx="30" cy="42" rx="17" ry="9" fill="#f5c542" />
      <path d="M14 40 L4 31 L8 29 L17 36 Z" fill="#f5c542" />
      <path d="M30 12 Q37 22 30 30 Q23 22 30 12 Z" fill="#fb923c" />
      <path d="M30 18 Q33 23 30 27 Q27 23 30 18 Z" fill="#fff7ed" />
    </>
  ),
  ark: (
    <>
      <rect x="9" y="34" width="46" height="20" rx="2.5" fill="#92400e" />
      <rect x="9" y="25" width="46" height="10" rx="2.5" fill="#b45309" />
      <rect x="29" y="25" width="6" height="29" fill="#f5c542" />
      <circle cx="19" cy="20" r="4.5" fill="#f5c542" />
      <circle cx="45" cy="20" r="4.5" fill="#f5c542" />
      <path d="M19 20 L32 25 L45 20" stroke="#f5c542" strokeWidth="2" fill="none" />
    </>
  ),
  olive: (
    <>
      <path d="M8 54 Q30 34 56 10" stroke="#65a30d" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <ellipse cx="20" cy="40" rx="8" ry="3.5" transform="rotate(-35 20 40)" fill="#84cc16" />
      <ellipse cx="30" cy="30" rx="8" ry="3.5" transform="rotate(-50 30 30)" fill="#84cc16" />
      <ellipse cx="42" cy="22" rx="8" ry="3.5" transform="rotate(-60 42 22)" fill="#a3e635" />
      <ellipse cx="50" cy="24" rx="6" ry="3" transform="rotate(20 50 24)" fill="#a3e635" />
      <circle cx="36" cy="40" r="3" fill="#3f6212" />
      <circle cx="26" cy="46" r="2.6" fill="#3f6212" />
    </>
  ),
  fish: (
    <>
      <ellipse cx="29" cy="32" rx="20" ry="12" fill="#ffffff" stroke="#1e4fd8" strokeWidth="2" />
      <polygon points="46,32 60,21 60,43" fill="#ffffff" stroke="#1e4fd8" strokeWidth="2" />
      <circle cx="18" cy="29" r="2.6" fill="#0a1433" />
      <path d="M22 36 Q29 42 36 36" stroke="#1e4fd8" strokeWidth="1.8" fill="none" />
    </>
  ),
  scroll: (
    <>
      <rect x="14" y="13" width="36" height="38" rx="3" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
      <rect x="9" y="8" width="46" height="8" rx="4" fill="#d97706" />
      <rect x="9" y="46" width="46" height="8" rx="4" fill="#d97706" />
      <path d="M21 22 H43 M21 29 H43 M21 36 H38 M21 43 H41" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  lamb: (
    <>
      <circle cx="24" cy="36" r="9" fill="#ffffff" />
      <circle cx="34" cy="32" r="10" fill="#ffffff" />
      <circle cx="43" cy="37" r="8" fill="#ffffff" />
      <ellipse cx="50" cy="26" rx="6" ry="5.5" fill="#1f2937" />
      <rect x="20" y="44" width="3" height="9" rx="1" fill="#1f2937" />
      <rect x="40" y="44" width="3" height="9" rx="1" fill="#1f2937" />
      <path d="M32 6 L32 16 M27 11 L37 11" stroke="#f5c542" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  star: <polygon points={starPoints(32, 33, 24, 10)} fill="#f5c542" stroke="#fff3c4" strokeWidth="1.2" />,
};

export function AvatarIcon({ kind, className = "", title }: { kind: string; className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title ?? kind}>
      {title ? <title>{title}</title> : null}
      {SHAPES[kind] ?? SHAPES.star}
    </svg>
  );
}

/** Pastille avatar circulaire prête à l'emploi. */
export function AvatarBadge({
  kind,
  size = 56,
  ring = "gold",
  className = "",
}: {
  kind: string;
  size?: number;
  ring?: "gold" | "royal" | "green" | "red" | "none";
  className?: string;
}) {
  const ringClass = {
    gold: "ring-[3px] ring-[#f5c542] shadow-[0_0_18px_rgba(245,197,66,0.45)]",
    royal: "ring-[3px] ring-[#4f7dff]",
    green: "ring-[3px] ring-[#22c55e]",
    red: "ring-[3px] ring-[#ef4444]",
    none: "",
  }[ring];
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#16307a] to-[#0a1433] ${ringClass} ${className}`}
      style={{ width: size, height: size, padding: size * 0.14 }}
    >
      <AvatarIcon kind={kind} className="h-full w-full" />
    </span>
  );
}
