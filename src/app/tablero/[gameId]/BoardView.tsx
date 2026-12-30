"use client";

import { useMemo } from "react";
import { formatBall } from "@/lib/bingo75";
import { useGameRealtime } from "@/lib/useGameRealtime";
import type { Game, WinnerRow, Player } from "@/lib/types";

const LETTERS = ["B", "I", "N", "G", "O"] as const;
const RANGES: [number, number][] = [
  [1, 15], [16, 30], [31, 45], [46, 60], [61, 75],
];

export function BoardView({
  game: initialGame,
  winners,
  players,
}: {
  game: Game;
  winners: WinnerRow[];
  players: Pick<Player, "id" | "name">[];
}) {
  const game = useGameRealtime(initialGame.id, initialGame);
  const drawn = useMemo(() => new Set(game.drawn_numbers), [game.drawn_numbers]);
  const last5 = game.drawn_numbers.slice(-5).reverse();
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? "Jugador";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm border border-black/5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">Tablero en vivo</p>
          <h1 className="text-2xl font-bold">{game.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {game.status === "lobby"
              ? "En espera"
              : game.status === "playing"
                ? "En juego"
                : "Finalizada"} · {game.drawn_numbers.length}/75 bolas
          </p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-xs uppercase tracking-wide text-muted">Última bola</div>
            <div className="mt-1 flex h-20 w-20 items-center justify-center rounded-full bg-accent text-3xl font-extrabold text-black shadow-sm">
              {game.current_number ?? "—"}
            </div>
            {game.current_number && (
              <div className="mt-1 text-sm font-semibold text-brand">
                {formatBall(game.current_number)}
              </div>
            )}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted">Últimas 5</div>
            <div className="mt-2 flex gap-2">
              {last5.length === 0 && <span className="text-sm text-muted">—</span>}
              {last5.map((n) => (
                <span
                  key={n}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-base font-bold text-brand"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
        <div className="overflow-x-auto">
          <div className="inline-grid min-w-[560px] grid-cols-[auto_repeat(15,minmax(0,1fr))] gap-1.5">
            {LETTERS.map((letter, li) => {
              const [lo, hi] = RANGES[li];
              const nums = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
              return (
                <div key={letter} className="contents">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-base font-extrabold text-white">
                    {letter}
                  </div>
                  {nums.map((n) => {
                    const isDrawn = drawn.has(n);
                    const isCurrent = game.current_number === n;
                    const color = isCurrent
                      ? "bg-accent text-black ring-2 ring-brand"
                      : isDrawn
                        ? "bg-brand text-white"
                        : "bg-background text-foreground/60";
                    return (
                      <div
                        key={n}
                        className={`flex h-11 items-center justify-center rounded-lg text-base font-semibold ${color}`}
                      >
                        {n}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {winners.length > 0 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
          <h2 className="text-lg font-semibold">Ganadores</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {winners.map((w) => (
              <span
                key={w.id}
                className="rounded-full bg-green-100 px-3 py-1.5 text-sm font-semibold text-green-800"
              >
                {name(w.player_id)} — {label(w.prize_type)}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function label(p: WinnerRow["prize_type"]) {
  return p === "linea" ? "Línea" : p === "esquinas" ? "4 esquinas" : "Bingo completo";
}
