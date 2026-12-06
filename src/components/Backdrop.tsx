import { AvatarIcon } from "./Symbols";

const FLOATERS = [
  { kind: "dove", left: "6%", top: "12%", size: 74, delay: "0s", dur: "11s" },
  { kind: "cross", left: "88%", top: "8%", size: 56, delay: "1.5s", dur: "13s" },
  { kind: "crown", left: "78%", top: "62%", size: 64, delay: "3s", dur: "12s" },
  { kind: "harp", left: "12%", top: "70%", size: 70, delay: "2s", dur: "14s" },
  { kind: "lamp", left: "50%", top: "86%", size: 52, delay: "4s", dur: "10s" },
  { kind: "olive", left: "93%", top: "34%", size: 60, delay: "0.5s", dur: "15s" },
  { kind: "fish", left: "30%", top: "6%", size: 46, delay: "2.5s", dur: "12s" },
  { kind: "scroll", left: "62%", top: "22%", size: 44, delay: "5s", dur: "16s" },
];

/** Décor de fond : bleu nuit, lumière dorée et symboles bibliques flottants. */
export function Backdrop({ dim = false }: { dim?: boolean }) {
  return (
    <div aria-hidden className="vino-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="vino-glow absolute left-1/2 top-[-18%] h-[70vh] w-[90vw] -translate-x-1/2 rounded-full" />
      <div className="vino-rays absolute inset-0 opacity-70" />
      {FLOATERS.map((f, i) => (
        <div
          key={i}
          className="vino-float absolute opacity-[0.16]"
          style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDelay: f.delay, animationDuration: f.dur }}
        >
          <AvatarIcon kind={f.kind} className="h-full w-full" />
        </div>
      ))}
      {dim ? <div className="absolute inset-0 bg-[#050b1f]/60" /> : null}
    </div>
  );
}
