"use client";

import { useEffect, useState } from "react";

/** Enregistre le service worker (PWA installable, shell hors-ligne minimal). */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* PWA optionnelle */
    });
  }, []);
  return null;
}

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Bouton « Installer l'application » (Android / Windows / macOS / Linux) + aide iPhone/iPad. */
export function InstallAppButton({ className = "" }: { className?: string }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setIsIos(/iPad|iPhone|iPod/.test(navigator.userAgent));
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  if (!deferred && !isIos) return null;

  return (
    <div className={className}>
      <button
        type="button"
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            setDeferred(null);
          } else {
            setShowIosHelp((s) => !s);
          }
        }}
        className="rounded-full border border-[#f5c542]/60 bg-[#f5c542]/10 px-5 py-2.5 text-sm font-semibold text-[#ffe08a] transition hover:bg-[#f5c542]/20"
      >
        📲 Installer VINO Game
      </button>
      {showIosHelp ? (
        <p className="mt-2 max-w-xs text-sm text-white/80">
          Touche <span className="font-bold">Partager</span> (⬆️) puis <span className="font-bold">« Sur l&apos;écran d&apos;accueil »</span>.
        </p>
      ) : null}
    </div>
  );
}
