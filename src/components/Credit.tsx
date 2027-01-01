export const APP_AUTHOR = "Berger Guy Landry Toukpo";

/** Mention d'auteur et de concepteur de VINO Game. */
export function AuthorCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-sm text-white/70 ${className}`}>
      Auteur et concepteur : <span className="font-semibold text-[#ffe08a]">{APP_AUTHOR}</span>
    </p>
  );
}
