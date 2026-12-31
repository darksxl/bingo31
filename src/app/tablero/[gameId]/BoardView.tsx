"use client";

import { useEffect, useMemo, useRef } from "react";
import { formatBall } from "@/lib/bingo75";
import { playBallSound, playWinSound, useSoundEnabled } from "@/lib/sound";
import { useGameRealtime } from "@/lib/useGameRealtime";
import type { Game, WinnerRow, Player } from "@/lib/types";

const LETTERS = ["B", "I", "N", "G", "O"] as const;
const RANGES: [number, number][] = [
  [1, 15], [16, 30], [31, 45], [46, 60], [61, 75],
];
const LETTER_COLORS = [
  "bg-bingo-b",
  "bg-bingo-i",
  "bg-bingo-n",
  "bg-bingo-g",
  "bg-bingo-o",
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
  const sound = useSoundEnabled();
  const prevBall = useRef(initialGame.current_number);
  const prevWinners = useRef(winners.length);

  useEffect(() => {
    if (game.current_number && game.current_number !== prevBall.current && sound.enabled) {
      playBallSound();
    }
    prevBall.current = game.current_number;
    if (winners.length > prevWinners.current && sound.enabled) playWinSound();
    prevWinners.current = winners.length;
  }, [game.current_number, winners.length, sound.enabled]);

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface">
      <div className="w-full h-1.5 bg-dark-tertiary" />
      <div className="flex flex-col gap-gutter-sm bg-dark-surface-container-low border-b border-dark-tertiary px-gutter-md py-gutter-sm">
        <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
          <span className="font-label text-label-sm text-dark-on-surface uppercase">Nochevieja en Familia</span>
          <span className="font-label text-label-sm text-dark-tertiary uppercase">Brindis 2026</span>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-gutter-lg px-gutter-lg py-gutter-lg">
        <header className="relative overflow-hidden rounded-xl border border-dark-tertiary shadow-sm festive-banner">
          <div className="px-gutter-lg py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg bg-gradient-to-r from-dark-surface-container-lowest/90 via-dark-surface-container-lowest/60 to-transparent">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-tertiary uppercase">BINGO 75 · EDICIÓN NOCHEVIEJA NOCTURNA</span>
              <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-dark-on-surface">{game.name}</h1>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Tablero en vivo · {statusLabel(game.status)} · {game.drawn_numbers.length}/75 bolas
              </p>
            </div>

            <div className="flex items-center gap-gutter-lg">
              <div className="flex flex-col items-center gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">Última bola</span>
                <div className="flex flex-col items-center">
                  <span className="w-3.5 h-1 rounded-t-sm bg-dark-tertiary" />
                  <div
                    key={game.current_number ?? "none"}
                    className="animate-ball-pop w-20 h-20 rounded-full bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary shadow-sm flex items-center justify-center"
                  >
                    <span className="font-mono text-display-lg-mobile tabular-nums">{game.current_number ?? "—"}</span>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-dark-tertiary tabular-nums">
                  {game.current_number ? formatBall(game.current_number) : "—"}
                </span>
              </div>

              <button
                type="button"
                onClick={sound.toggle}
                className="tap inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-md py-2 font-label text-label-sm bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {sound.enabled ? "volume_up" : "volume_off"}
                </span>
                <span>{sound.enabled ? "Sonido" : "Silencio"}</span>
              </button>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">Últimas 5</span>
                <div className="flex items-center gap-gutter-xs">
                  {last5.length === 0 && <span className="font-body text-body-sm text-dark-on-surface-variant">—</span>}
                  {last5.map((n) => (
                    <span
                      key={n}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-primary-soft text-dark-on-primary-soft border border-dark-primary font-mono text-mono-sm tabular-nums"
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="rounded-xl border border-dark-tertiary bg-dark-surface-container-low p-gutter-lg shadow-sm">
          <div className="overflow-x-auto">
            <div className="inline-grid min-w-[640px] gap-1.5" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
              {LETTERS.map((letter, li) => {
                const [lo, hi] = RANGES[li];
                const nums = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
                return (
                  <div key={letter} className="contents">
                    <div className={`flex h-11 items-center justify-center rounded-md ${LETTER_COLORS[li]} text-on-bingo-badge shadow-sm`}>
                      <span className="font-headline text-label-lg">{letter}</span>
                    </div>
                    {nums.map((n) => {
                      const isDrawn = drawn.has(n);
                      const isCurrent = game.current_number === n;
                      const color = isCurrent
                        ? "rounded-full bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary font-mono font-bold shadow-sm"
                        : isDrawn
                          ? "rounded-full bg-dark-primary text-dark-on-primary border border-dark-tertiary font-mono font-bold"
                          : "rounded-md bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant font-mono";
                      return (
                        <div
                          key={n}
                          className={`flex h-11 items-center justify-center text-mono-sm tabular-nums ${color}`}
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
          <section className="rounded-xl border border-dark-tertiary bg-dark-surface-container-low p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-title-lg text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                emoji_events
              </span>
              <h2 className="font-title text-title-lg text-dark-on-surface">Ganadores</h2>
            </div>
            <div className="flex flex-wrap gap-gutter-sm">
              {winners.map((w) => (
                <span
                  key={w.id}
                  className="rounded-full bg-dark-secondary-container px-gutter-md py-1.5 font-label text-label-lg text-dark-on-secondary-container"
                >
                  {name(w.player_id)} — {label(w.prize_type)}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function statusLabel(s: Game["status"]) {
  return s === "lobby" ? "En espera" : s === "playing" ? "En juego" : "Finalizada";
}

function label(p: WinnerRow["prize_type"]) {
  return p === "linea" ? "Línea" : p === "esquinas" ? "4 esquinas" : "Bingo completo";
}
