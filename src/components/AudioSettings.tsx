"use client";

import { useState } from "react";
import { audio, useAudioSettings } from "@/lib/audio";

/** Bouton et panneau de réglages : volume, musique de fond, effets sonores. */
export function AudioSettings({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const settings = useAudioSettings();
  const [open, setOpen] = useState(false);
  const btn =
    tone === "dark"
      ? "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
      : "bg-[#0a1433] text-white hover:bg-[#16307a]";
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          audio.unlock();
          setOpen((o) => !o);
        }}
        aria-label="Réglages du son"
        className={`grid h-12 w-12 place-items-center rounded-full text-2xl transition ${btn}`}
      >
        {settings.music || settings.sfx ? "🔊" : "🔇"}
      </button>
      {open ? (
        <div className="absolute right-0 z-[70] mt-3 w-72 rounded-2xl bg-[#0a1433]/95 p-5 text-white shadow-2xl ring-1 ring-[#f5c542]/40 backdrop-blur">
          <p className="font-display text-lg font-bold text-[#ffe08a]">Réglages du son</p>
          <label className="mt-4 block text-sm font-semibold">
            Volume : {Math.round(settings.volume * 100)} %
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) => audio.update({ volume: Number(e.target.value) / 100 })}
              className="mt-2 w-full accent-[#f5c542]"
            />
          </label>
          <label className="mt-4 flex cursor-pointer items-center justify-between text-base font-medium">
            Musique de fond
            <input
              type="checkbox"
              checked={settings.music}
              onChange={(e) => audio.update({ music: e.target.checked })}
              className="h-6 w-6 accent-[#f5c542]"
            />
          </label>
          <label className="mt-3 flex cursor-pointer items-center justify-between text-base font-medium">
            Effets sonores
            <input
              type="checkbox"
              checked={settings.sfx}
              onChange={(e) => audio.update({ sfx: e.target.checked })}
              className="h-6 w-6 accent-[#f5c542]"
            />
          </label>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-5 w-full rounded-xl bg-[#f5c542] py-2 font-bold text-[#0a1433]"
          >
            Fermer
          </button>
        </div>
      ) : null}
    </div>
  );
}
