"use client";

import { useEffect, useState } from "react";

/** Fichiers optionnels placés dans /public (utilisés si aucun logo n'a été téléversé). */
const FILE_SOURCES = ["/logo-vino.png", "/logo-vino.jpg", "/logo-vino.jpeg", "/logo-vino.webp"];
const BRANDING_EVENT = "vino:branding-changed";

type BrandingInfo = { hasLogo: boolean; version: number };
const NONE: BrandingInfo = { hasLogo: false, version: 0 };

let brandingCache: Promise<BrandingInfo> | null = null;

function getBranding(): Promise<BrandingInfo> {
  if (!brandingCache) {
    brandingCache = fetch("/api/branding", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<BrandingInfo>) : NONE))
      .catch(() => NONE);
  }
  return brandingCache;
}

/** À appeler après l'enregistrement ou la suppression du logo : toutes les en-têtes se mettent à jour. */
export function notifyBrandingChanged(): void {
  brandingCache = null;
  window.dispatchEvent(new Event(BRANDING_EVENT));
}

function probe(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 0);
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

type Source = { kind: "custom" | "file"; src: string } | { kind: "svg" };

/**
 * Logo VINO-ESVI affiché sur toutes les pages.
 * Ordre de priorité : logo téléversé par l'administrateur → fichier dans /public → reproduction vectorielle.
 */
export function LogoMark({ size = 96, className = "" }: { size?: number; className?: string }) {
  const [source, setSource] = useState<Source | null>(null);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    const onChange = () => setRev((r) => r + 1);
    window.addEventListener(BRANDING_EVENT, onChange);
    return () => window.removeEventListener(BRANDING_EVENT, onChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const info = await getBranding();
      if (info.hasLogo) {
        if (!cancelled) setSource({ kind: "custom", src: `/api/branding/logo?v=${info.version}` });
        return;
      }
      for (const candidate of FILE_SOURCES) {
        if (await probe(candidate)) {
          if (!cancelled) setSource({ kind: "file", src: candidate });
          return;
        }
      }
      if (!cancelled) setSource({ kind: "svg" });
    })();
    return () => {
      cancelled = true;
    };
  }, [rev]);

  if (!source || source.kind === "svg") return <LogoSvg size={size} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={source.src}
      alt="Logo officiel VINO-ESVI"
      width={size}
      height={size}
      className={`object-contain drop-shadow-[0_0_28px_rgba(245,197,66,0.35)] ${className}`}
      onError={() => setSource({ kind: "svg" })}
    />
  );
}

export function LogoSvg({ size = 96, className = "" }: { size?: number; className?: string }) {
  const beads = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    return { x: 100 + Math.cos(a) * 84, y: 100 + Math.sin(a) * 84 };
  });
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`drop-shadow-[0_0_28px_rgba(245,197,66,0.35)] ${className}`}
      role="img"
      aria-label="Logo VINO-ESVI"
    >
      <defs>
        <radialGradient id="vino-bead" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#d9a46a" />
          <stop offset="0.6" stopColor="#8a5a2b" />
          <stop offset="1" stopColor="#4a2a10" />
        </radialGradient>
        <linearGradient id="vino-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a3" />
          <stop offset="0.5" stopColor="#f5c542" />
          <stop offset="1" stopColor="#b7791f" />
        </linearGradient>
      </defs>
      {beads.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="9" fill="url(#vino-bead)" stroke="#3b1f0b" strokeWidth="1" />
      ))}
      <path d="M100 6 L104 14 L96 14 Z" fill="url(#vino-gold)" />
      <circle cx="100" cy="100" r="64" fill="#0a1433" stroke="url(#vino-gold)" strokeWidth="3.5" />
      <rect x="95" y="46" width="10" height="64" rx="3" fill="url(#vino-gold)" />
      <rect x="78" y="62" width="44" height="10" rx="3" fill="url(#vino-gold)" />
      <circle cx="100" cy="67" r="5" fill="#ffffff" opacity="0.85" />
      <text x="100" y="134" textAnchor="middle" fontSize="15" fontWeight="700" fill="url(#vino-gold)" fontFamily="serif" letterSpacing="1">
        VINO-ESVI
      </text>
    </svg>
  );
}
