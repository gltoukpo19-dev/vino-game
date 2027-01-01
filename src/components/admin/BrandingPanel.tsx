"use client";

import { useEffect, useState } from "react";
import { LogoMark, notifyBrandingChanged } from "@/components/Logo";
import { MINISTRY_NAME } from "@/lib/constants";
import { api, ApiErr, btnGhost, btnPrimary, cardCls, Notice, Section } from "./ui";

const MAX_SIDE = 512;
const MAX_CHARS = 1_300_000;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Lecture du fichier impossible."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image non reconnue."));
    img.src = src;
  });
}

/** Redimensionne le logo (512 px max), conserve la transparence, et l'allège si nécessaire. */
async function prepareLogo(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Format accepté : PNG (fond transparent recommandé), JPEG ou WebP.");
  }
  if (file.size > 10 * 1024 * 1024) throw new Error("Fichier trop lourd (10 Mo maximum).");
  const img = await loadImage(await readAsDataUrl(file));
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Traitement d'image indisponible sur cet appareil.");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let out = canvas.toDataURL("image/png");
  for (const quality of [0.92, 0.85, 0.75]) {
    if (out.length <= MAX_CHARS) break;
    out = canvas.toDataURL("image/webp", quality);
  }
  if (out.length > MAX_CHARS) throw new Error("Image trop détaillée : choisis un fichier plus simple.");
  return out;
}

export function BrandingPanel() {
  const [hasLogo, setHasLogo] = useState(false);
  const [version, setVersion] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const refresh = async () => {
    const r = await api<{ hasLogo: boolean; version: number }>("/api/branding");
    setHasLogo(r.hasLogo);
    setVersion(r.version);
  };

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, []);

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setInfo(null);
    try {
      setPreview(await prepareLogo(file));
    } catch (e) {
      setPreview(null);
      setError(e instanceof Error ? e.message : "Fichier invalide.");
    }
  };

  const save = async () => {
    if (!preview) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await api("/api/admin/branding", { json: { dataUrl: preview } });
      setPreview(null);
      await refresh();
      notifyBrandingChanged();
      setInfo("Logo enregistré. Il apparaît maintenant en en-tête de toutes les pages.");
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("Revenir au logo par défaut ?")) return;
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/branding", { method: "DELETE" });
      await refresh();
      notifyBrandingChanged();
      setInfo("Logo par défaut rétabli.");
    } catch (e) {
      setError(e instanceof ApiErr ? e.message : "Action impossible.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-black">Identité visuelle</h1>
        <p className="text-base text-white/70">
          Téléverse le logo officiel du ministère. Il remplace le logo par défaut en en-tête de l&apos;accueil, des parties,
          de l&apos;écran géant et de l&apos;espace organisateur.
        </p>
      </div>

      {info ? <Notice kind="ok">{info}</Notice> : null}
      {error ? <Notice kind="error">{error}</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Logo actuel">
          <div className="grid aspect-square place-items-center rounded-2xl bg-[#050b1f] p-6 ring-1 ring-white/10">
            {hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/branding/logo?v=${version}`} alt="Logo actuel" className="max-h-full max-w-full object-contain" />
            ) : (
              <LogoMark size={200} />
            )}
          </div>
          <p className="mt-3 text-sm text-white/70">
            {hasLogo ? "Logo personnalisé téléversé." : "Logo par défaut (reproduction vectorielle ou fichier dans /public)."}
          </p>
          {hasLogo ? (
            <button type="button" disabled={busy} onClick={reset} className={`${btnGhost} mt-4`}>
              Rétablir le logo par défaut
            </button>
          ) : null}
        </Section>

        <Section title="Nouveau logo">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void onPick(e.target.files?.[0])}
            className="block w-full text-sm text-white/80 file:mr-4 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#f5c542] file:px-4 file:py-2.5 file:font-bold file:text-[#0a1433]"
          />
          <p className="mt-2 text-xs text-white/60">PNG à fond transparent recommandé, carré, 512 × 512 px minimum. Taille maximale : 10 Mo.</p>

          {preview ? (
            <div className="mt-5 space-y-4">
              <p className="text-sm font-semibold text-[#ffe08a]">Aperçu avant enregistrement</p>
              <div className="grid place-items-center rounded-2xl bg-[#050b1f] p-6 ring-1 ring-[#f5c542]/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Aperçu du nouveau logo" className="max-h-44 max-w-full object-contain" />
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busy} onClick={save} className={btnPrimary}>
                  {busy ? "Enregistrement…" : "Enregistrer ce logo"}
                </button>
                <button type="button" disabled={busy} onClick={() => setPreview(null)} className={btnGhost}>
                  Annuler
                </button>
              </div>
            </div>
          ) : null}
        </Section>
      </div>

      <Section title="Aperçu de l'en-tête">
        <div className={`${cardCls} flex items-center gap-4 bg-[#0a1433]/80`}>
          <LogoMark size={64} />
          <div>
            <p className="font-display text-sm tracking-[0.2em] text-[#ffe08a] sm:text-base">{MINISTRY_NAME}</p>
            <p className="font-display text-2xl font-black text-white">VINO Game</p>
          </div>
        </div>
      </Section>
    </div>
  );
}
