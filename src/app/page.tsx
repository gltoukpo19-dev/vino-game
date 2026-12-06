"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Backdrop } from "@/components/Backdrop";
import { InstallAppButton } from "@/components/PwaTools";
import { LogoMark } from "@/components/Logo";
import { AudioSettings } from "@/components/AudioSettings";
import { MINISTRY_NAME, APP_TAGLINE } from "@/lib/constants";
import { AuthorCredit } from "@/components/Credit";
import { listSessions, type StoredSession } from "@/lib/use-game";

export default function HomePage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<StoredSession[]>([]);

  useEffect(() => {
    setSessions(listSessions());
  }, []);

  const submitPin = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setPinError("Le code PIN comporte 6 chiffres.");
      return;
    }
    setPinError(null);
    router.push(`/rejoindre?code=${pin}`);
  };

  return (
    <main className="relative min-h-dvh overflow-hidden px-5 pb-10 pt-6 sm:pt-10">
      <Backdrop />

      <div className="absolute right-4 top-4 z-10">
        <AudioSettings />
      </div>

      <header className="mx-auto flex max-w-5xl flex-col items-center text-center">
        <LogoMark size={148} className="pop-in" />
        <p className="mt-4 font-display text-[clamp(0.7rem,1.6vw,0.95rem)] font-semibold tracking-[0.32em] text-[#ffe08a]">
          {MINISTRY_NAME}
        </p>
        <h1 className="gold-text shine-title mt-3 font-display text-[clamp(3.8rem,12vw,8.5rem)] font-black leading-[0.95]">
          VINO Game
        </h1>
        <p className="mt-3 font-display text-[clamp(1.1rem,2.8vw,1.75rem)] italic text-white/90">{APP_TAGLINE}</p>
        <p className="mt-5 max-w-2xl text-[clamp(1rem,2.1vw,1.25rem)] leading-relaxed text-white/80">
          Un jeu biblique en direct sur l&apos;Ancien et le Nouveau Testament. Réponds vite, progresse au classement,
          puis découvre le podium et le souvenir que le ministère te réserve.
        </p>
      </header>

      <section className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-2">
        {/* Rubrique 1 : code PIN */}
        <form onSubmit={submitPin} className="card-night rounded-3xl p-7 sm:p-9">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#f5c542]/15 text-4xl">🔢</span>
            <div>
              <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-bold text-[#ffe08a]">Entrer le code PIN</h2>
              <p className="text-base text-white/75">Le code à 6 chiffres affiché par l&apos;organisateur.</p>
            </div>
          </div>
          <label htmlFor="pin" className="sr-only">
            Code PIN
          </label>
          <input
            id="pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="• • • • • •"
            className="mt-6 w-full rounded-2xl border-2 border-white/15 bg-[#050b1f]/70 px-4 py-4 text-center font-display text-[clamp(2rem,6vw,2.75rem)] font-bold tracking-[0.35em] text-white placeholder:text-white/25 focus:border-[#f5c542] focus:outline-none"
          />
          {pinError ? <p className="mt-3 text-center text-base font-semibold text-[#fca5a5]">{pinError}</p> : null}
          <button
            type="submit"
            className="btn-gold mt-5 w-full rounded-2xl py-4 text-lg font-extrabold uppercase tracking-wide"
          >
            Continuer
          </button>
        </form>

        {/* Rubrique 2 : rejoindre */}
        <div className="card-night flex flex-col rounded-3xl p-7 sm:p-9">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#4f7dff]/20 text-4xl">✨</span>
            <div>
              <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] font-bold text-[#ffe08a]">Rejoindre</h2>
              <p className="text-base text-white/75">Ton nom, ton icône biblique, puis la salle d&apos;attente.</p>
            </div>
          </div>
          <ul className="mt-6 space-y-3 text-base text-white/85">
            <li>✅ Choisis ton nom ou prénom</li>
            <li>✅ Saisis le code de la partie</li>
            <li>✅ Choisis ton symbole biblique</li>
            <li>✅ Attends le lancement officiel</li>
          </ul>
          <Link
            href="/rejoindre"
            className="btn-royal mt-auto block w-full rounded-2xl py-4 text-center text-lg font-extrabold uppercase tracking-wide"
          >
            Rejoindre une partie
          </Link>
        </div>
      </section>

      {sessions.length > 0 ? (
        <section className="mx-auto mt-8 max-w-5xl rounded-3xl glass p-6">
          <h3 className="font-display text-xl font-bold text-[#ffe08a]">Reprendre ma partie</h3>
          <div className="mt-3 flex flex-wrap gap-3">
            {sessions.map((s) => (
              <Link
                key={s.code}
                href={`/jeu/${s.code}`}
                className="rounded-full bg-white/10 px-5 py-2.5 text-base font-semibold ring-1 ring-white/20 hover:bg-white/20"
              >
                Partie {s.code}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <footer className="mx-auto mt-12 flex max-w-5xl flex-col items-center gap-4 text-center">
        <InstallAppButton />
        <p className="text-sm text-white/60">
          Compatible Android, iPhone, iPad, Windows, Linux et macOS — installable comme une application.
        </p>
        <AuthorCredit className="mb-1" />
        <Link href="/admin" className="text-xs text-white/35 underline-offset-4 hover:text-white/60 hover:underline">
          Espace organisateur
        </Link>
      </footer>
    </main>
  );
}
