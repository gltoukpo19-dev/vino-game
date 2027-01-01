import { AvatarBadge } from "./Symbols";

export type PodiumEntry = { rank: number; name: string; avatar: string; score: number };

function Crown() {
  return (
    <svg viewBox="0 0 64 40" className="crown-glow h-12 w-16 sm:h-16 sm:w-24" aria-hidden>
      <path d="M4 36 L8 8 L22 22 L32 2 L42 22 L56 8 L60 36 Z" fill="url(#crownGold)" stroke="#b7791f" strokeWidth="1.5" />
      <rect x="4" y="32" width="56" height="6" rx="2" fill="#f5c542" />
      <circle cx="32" cy="10" r="3" fill="#4f7dff" />
      <circle cx="8" cy="8" r="2.4" fill="#e11d48" />
      <circle cx="56" cy="8" r="2.4" fill="#e11d48" />
      <defs>
        <linearGradient id="crownGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.5" stopColor="#f5c542" />
          <stop offset="1" stopColor="#b7791f" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Medal({ rank }: { rank: 2 | 3 }) {
  const fill = rank === 2 ? "url(#silverMedal)" : "url(#bronzeMedal)";
  return (
    <svg viewBox="0 0 48 60" className="h-12 w-10 sm:h-16 sm:w-14" aria-hidden>
      <path d="M14 0 L22 22 L10 22 Z" fill={rank === 2 ? "#cbd5e1" : "#c2410c"} />
      <path d="M34 0 L26 22 L38 22 Z" fill={rank === 2 ? "#94a3b8" : "#9a3412"} />
      <circle cx="24" cy="38" r="20" fill={fill} stroke={rank === 2 ? "#64748b" : "#7c2d12"} strokeWidth="2" />
      <circle cx="24" cy="38" r="13" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
      <text x="24" y="44" textAnchor="middle" fontSize="16" fontWeight="800" fill="#0a1433" fontFamily="serif">
        {rank}
      </text>
      <defs>
        <radialGradient id="silverMedal" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#cbd5e1" />
          <stop offset="1" stopColor="#64748b" />
        </radialGradient>
        <radialGradient id="bronzeMedal" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fdba74" />
          <stop offset="0.6" stopColor="#c2410c" />
          <stop offset="1" stopColor="#7c2d12" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Podium spectaculaire : couronne scintillante (1er), médaille argentée (2e), bronze (3e). */
export function Podium({ winners, size = "md" }: { winners: PodiumEntry[]; size?: "md" | "xl" }) {
  const byRank = (r: number) => winners.find((w) => w.rank === r) ?? null;
  const first = byRank(1);
  const second = byRank(2);
  const third = byRank(3);
  const big = size === "xl";
  const column = (w: PodiumEntry | null, rank: 1 | 2 | 3) => {
    const heights = { 1: big ? "h-[22vh]" : "h-28 sm:h-36", 2: big ? "h-[16vh]" : "h-20 sm:h-28", 3: big ? "h-[12vh]" : "h-14 sm:h-20" };
    const colors = {
      1: "from-[#ffe08a] via-[#f5c542] to-[#b7791f]",
      2: "from-[#f8fafc] via-[#cbd5e1] to-[#64748b]",
      3: "from-[#fdba74] via-[#c2410c] to-[#7c2d12]",
    };
    const delay = { 1: "0.9s", 2: "0.45s", 3: "0s" }[rank];
    return (
      <div className="podium-rise flex w-[30%] max-w-[260px] flex-col items-center" style={{ animationDelay: delay }}>
        {w ? (
          <>
            {rank === 1 ? <Crown /> : rank === 2 ? <Medal rank={2} /> : <Medal rank={3} />}
            <AvatarBadge kind={w.avatar} size={big ? 110 : 64} ring="gold" className="mt-1" />
            <p className={`mt-2 max-w-full truncate text-center font-display font-bold text-white ${big ? "text-[clamp(1.4rem,2.6vw,2.6rem)]" : "text-base sm:text-xl"}`}>
              {w.name}
            </p>
            <p className={`font-semibold text-[#ffe08a] ${big ? "text-[clamp(1.1rem,2vw,2rem)]" : "text-sm sm:text-lg"}`}>
              {w.score} pts
            </p>
          </>
        ) : (
          <div className="h-16" />
        )}
        <div
          className={`mt-3 grid w-full place-items-center rounded-t-2xl bg-gradient-to-b ${colors[rank]} ${heights[rank]} shadow-[inset_0_2px_0_rgba(255,255,255,0.5),0_18px_40px_rgba(0,0,0,0.35)]`}
        >
          <span className={`font-display font-black text-[#0a1433] ${big ? "text-[clamp(3rem,6vw,6rem)]" : "text-4xl sm:text-6xl"}`}>{rank}</span>
        </div>
      </div>
    );
  };
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4">
      {column(second, 2)}
      {column(first, 1)}
      {column(third, 3)}
    </div>
  );
}
