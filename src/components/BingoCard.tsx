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
  "bg-rose-600",
  "bg-amber-500",
  "bg-emerald-600",
  "bg-sky-600",
  "bg-violet-600",
];

export function BingoCard({ numbers, drawn, marked, onToggle, size = "md", highlightWins }: Props) {
  const cell = size === "sm" ? "h-9 w-9 text-sm" : "h-12 w-12 text-base sm:h-14 sm:w-14";
  const head = size === "sm" ? "h-8 w-9 text-xs" : "h-9 w-12 text-sm sm:w-14";
  return (
    <div className="inline-block rounded-2xl border border-black/10 bg-white p-2 shadow-sm">
      <div className="grid grid-cols-5 gap-1">
        {HEADERS.map((h, i) => (
          <div
            key={h}
            className={`${head} flex items-center justify-center rounded-lg font-extrabold text-white ${HEADER_COLORS[i]}`}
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

            const base = "flex items-center justify-center rounded-lg font-bold transition-colors select-none";
            const state = isFree
              ? "bg-accent text-black"
              : isHit
                ? "bg-brand text-white"
                : "bg-background text-foreground";
            const winRing = winCell && isHit ? " ring-2 ring-accent ring-offset-1" : "";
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
                {isFree ? "★" : value}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
