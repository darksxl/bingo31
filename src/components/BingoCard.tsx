import type { CardNumbers } from "@/lib/bingo75";

type Props = {
  numbers: CardNumbers;
  drawn: Set<number>;
  marked?: Set<number>;
  onToggle?: (num: number) => void;
  size?: "sm" | "md";
  highlightWins?: { rows?: number[]; cols?: number[]; diags?: number[]; corners?: boolean; full?: boolean };
};

const HEADERS = ["B", "I", "N", "G", "O"] as const;
const HEADER_COLORS = [
  "bg-bingo-b",
  "bg-bingo-i",
  "bg-bingo-n",
  "bg-bingo-g",
  "bg-bingo-o",
];

export function BingoCard({ numbers, drawn, marked, onToggle, size = "md", highlightWins }: Props) {
  const cell =
    size === "sm"
      ? "h-10 w-10 sm:h-11 sm:w-11 text-mono-sm"
      : "h-12 w-12 sm:h-14 sm:w-14 text-mono-cell";
  const head =
    size === "sm"
      ? "h-9 w-10 sm:h-10 sm:w-11 text-label-sm"
      : "h-10 w-12 sm:h-11 sm:w-14 text-label-lg";
  return (
    <div className="inline-block rounded-xl border border-dark-tertiary bg-dark-surface-container-lowest p-gutter-sm shadow-sm">
      <div className="grid grid-cols-5 gap-1.5">
        {HEADERS.map((h, i) => (
          <div
            key={h}
            className={`${head} flex items-center justify-center rounded-sm font-headline font-bold text-on-bingo-badge print:bg-neutral-200 print:text-black ${HEADER_COLORS[i]}`}
          >
            {h}
          </div>
        ))}
        {numbers.map((row, r) =>
          row.map((value, c) => {
            const isFree = value === null;
            const isDrawn = value !== null && drawn.has(value);
            const isManual = value !== null && marked?.has(value);
            const isHit = isFree || isDrawn || isManual;
            const winCell =
              highlightWins?.full ||
              highlightWins?.rows?.includes(r) ||
              highlightWins?.cols?.includes(c) ||
              (highlightWins?.diags?.includes(0) && r === c) ||
              (highlightWins?.diags?.includes(1) && r === 4 - c) ||
              (highlightWins?.corners &&
                ((r === 0 && c === 0) ||
                  (r === 0 && c === 4) ||
                  (r === 4 && c === 0) ||
                  (r === 4 && c === 4)));

            const base = "flex items-center justify-center font-mono font-bold transition-colors select-none tabular-nums";
            const state = isFree
              ? "bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary rounded-full shadow-sm print:bg-neutral-300 print:text-black print:border-black"
              : isHit
                ? "bg-dark-primary text-dark-on-primary border-2 border-dark-tertiary rounded-full shadow-sm print:bg-neutral-800 print:text-white print:border-black"
                : "bg-dark-surface-container text-dark-on-surface rounded-md border border-dark-outline-variant print:bg-white print:text-black print:border-neutral-500";
            const winRing = winCell && isHit ? " ring-2 ring-dark-tertiary ring-offset-1 ring-offset-dark-surface-container-lowest" : "";
            const clickable = onToggle && value !== null ? " cursor-pointer active:scale-95" : "";

            return (
              <button
                type="button"
                key={`${r}-${c}`}
                disabled={!onToggle || value === null}
                onClick={() => value !== null && onToggle?.(value)}
                className={`${cell} ${base} ${state} ${winRing} ${clickable}`}
                aria-label={isFree ? "Libre" : `Número ${value}`}
              >
                {isFree ? (
                  <span className="material-symbols-outlined text-title-lg" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                    star
                  </span>
                ) : (
                  value
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
