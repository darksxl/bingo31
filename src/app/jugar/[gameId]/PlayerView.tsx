"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BingoCard } from "@/components/BingoCard";
import { formatBall } from "@/lib/bingo75";
import { getPrizeStatus } from "@/lib/winCheck";
import { playBallSound, playWinSound, useSoundEnabled } from "@/lib/sound";
import { useGameRealtime } from "@/lib/useGameRealtime";
import { useWakeLock } from "@/lib/useWakeLock";
import type { CardRow, Game, Player } from "@/lib/types";

type Props = {
  game: Game;
  player: Player;
  cards: CardRow[];
};

export function PlayerView({ game: initialGame, player, cards }: Props) {
  const game = useGameRealtime(initialGame.id, initialGame);
  const drawn = useMemo(() => new Set(game.drawn_numbers), [game.drawn_numbers]);
  const [autoMark, setAutoMark] = useState(false);
  const [manual, setManual] = useState<Record<string, number[]>>({});
  const [active, setActive] = useState(0);
  const wakeLock = useWakeLock();
  const sound = useSoundEnabled();
  const prevBall = useRef(initialGame.current_number);
  const prevWin = useRef(false);

  const anyWin = useMemo(
    () => cards.some((c) => getPrizeStatus(c.numbers, game.drawn_numbers).complete),
    [cards, game.drawn_numbers],
  );

  useEffect(() => {
    if (game.current_number && game.current_number !== prevBall.current && sound.enabled) {
      playBallSound();
    }
    prevBall.current = game.current_number;
    if (anyWin && !prevWin.current && sound.enabled) playWinSound();
    prevWin.current = anyWin;
  }, [game.current_number, anyWin, sound.enabled]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next: Record<string, number[]> = {};
      for (const c of cards) {
        try {
          const raw = localStorage.getItem(key(game.id, c.id));
          if (raw) next[c.id] = JSON.parse(raw);
        } catch { /* ignore */ }
      }
      setManual(next);
      try {
        const am = localStorage.getItem(`bingo:${game.id}:automark`);
        if (am) setAutoMark(am === "1");
      } catch { /* ignore */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [game.id, cards]);

  const toggleManual = (cardId: string, num: number) => {
    setManual((prev) => {
      const cur = new Set(prev[cardId] ?? []);
      if (cur.has(num)) cur.delete(num); else cur.add(num);
      const arr = Array.from(cur);
      try { localStorage.setItem(key(game.id, cardId), JSON.stringify(arr)); } catch { /* ignore */ }
      return { ...prev, [cardId]: arr };
    });
  };

  const toggleAuto = () => {
    setAutoMark((v) => {
      const nv = !v;
      try { localStorage.setItem(`bingo:${game.id}:automark`, nv ? "1" : "0"); } catch { /* ignore */ }
      return nv;
    });
  };

  const last5 = game.drawn_numbers.slice(-5).reverse();
  const currentCard = cards[active];

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface">
      <div className="w-full h-1.5 bg-dark-tertiary" />
      <div className="no-print flex flex-col gap-gutter-md bg-dark-surface-container-low border-b border-dark-tertiary px-gutter-md py-gutter-sm">
        <div className="flex items-center justify-between max-w-3xl w-full mx-auto">
          <span className="font-label text-label-sm text-dark-on-surface uppercase">Nochevieja en Familia</span>
          <span className="font-label text-label-sm text-dark-tertiary uppercase">Brindis 2026</span>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-gutter-lg px-gutter-md py-gutter-lg">
        <header className="no-print relative overflow-hidden rounded-xl border border-dark-tertiary shadow-sm festive-banner">
          <div className="px-gutter-lg py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md bg-gradient-to-r from-dark-surface-container-lowest/90 via-dark-surface-container-lowest/60 to-transparent">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-tertiary uppercase">BINGO 75 · EDICIÓN NOCHEVIEJA NOCTURNA</span>
              <h1 className="font-headline text-display-lg-mobile sm:text-display-lg text-dark-on-surface">
                Hola, {player.name}
              </h1>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                {cards.length} {cards.length === 1 ? "cartón" : "cartones"} · {statusLabel(game.status)}
              </p>
            </div>

            <div className="flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">Última bola</span>
              <div className="flex flex-col items-center">
                <span className="w-3.5 h-1 rounded-t-sm bg-dark-tertiary" />
                <div
                  key={game.current_number ?? "none"}
                  className="animate-ball-pop w-16 h-16 rounded-full bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary shadow-sm flex items-center justify-center"
                >
                  <span className="font-mono text-mono-ball tabular-nums">{game.current_number ?? "—"}</span>
                </div>
              </div>
              <span className="font-mono text-mono-sm text-dark-tertiary tabular-nums">
                {game.current_number ? formatBall(game.current_number) : "—"}
              </span>
            </div>
          </div>

          <div className="px-gutter-lg py-gutter-sm bg-dark-surface-container-lowest/85 border-t border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">Últimas 5</span>
              <div className="flex items-center gap-gutter-xs">
                {last5.length === 0 && <span className="font-body text-body-sm text-dark-on-surface-variant">—</span>}
                {last5.map((n) => (
                  <span
                    key={n}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-dark-primary-soft text-dark-on-primary-soft border border-dark-primary font-mono text-mono-sm tabular-nums"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
            <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
              Salieron: {game.drawn_numbers.length}/75
            </span>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-xl bg-dark-surface-container-low border border-dark-outline-variant px-gutter-lg py-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg text-dark-tertiary" aria-hidden="true">
              auto_awesome
            </span>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-dark-on-surface">Auto-marcar</span>
              <span className="font-body text-body-sm text-dark-on-surface-variant">Marca automáticamente las bolas que salen</span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoMark}
            onClick={toggleAuto}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
              autoMark ? "bg-dark-primary" : "bg-dark-surface-container-highest border border-dark-outline-variant"
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full shadow-sm transition-transform ${
                autoMark ? "translate-x-7 bg-dark-on-primary" : "translate-x-1 bg-dark-outline"
              }`}
            />
          </button>
        </div>

        <div className="no-print flex flex-wrap items-center gap-gutter-sm">
          {wakeLock.supported && (
            <button
              type="button"
              onClick={wakeLock.toggle}
              className={`tap inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-md py-2 font-label text-label-sm border transition-colors ${
                wakeLock.enabled
                  ? "bg-dark-primary-soft text-dark-on-primary-soft border-dark-primary"
                  : "bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:bg-dark-surface-container-high"
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {wakeLock.enabled ? "screen_lock_portrait" : "mobile_screen_share"}
              </span>
              <span>{wakeLock.enabled ? "Pantalla activa" : "Evitar apagado"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={sound.toggle}
            className="tap inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-md py-2 font-label text-label-sm bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {sound.enabled ? "volume_up" : "volume_off"}
            </span>
            <span>{sound.enabled ? "Sonido" : "Silencio"}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="tap inline-flex items-center justify-center gap-gutter-xs rounded-full px-gutter-md py-2 font-label text-label-sm bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">print</span>
            <span>Imprimir cartones</span>
          </button>
        </div>

        {cards.length > 1 && (
          <div className="no-print flex flex-wrap gap-gutter-sm">
            {cards.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setActive(i)}
                className={`tap rounded-full px-gutter-md py-2 font-label text-label-lg transition-colors ${
                  i === active
                    ? "bg-gold-accent text-on-gold-accent border border-dark-tertiary shadow-sm"
                    : "bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container-high"
                }`}
              >
                Cartón #{c.card_index}
              </button>
            ))}
          </div>
        )}

        {currentCard && (
          <CardPanel
            card={currentCard}
            drawn={drawn}
            game={game}
            manual={new Set(manual[currentCard.id] ?? [])}
            onToggle={(n) => toggleManual(currentCard.id, n)}
            autoMark={autoMark}
          />
        )}

        <div className="hidden print:flex flex-col gap-gutter-lg">
          {cards.map((c) => (
            <div key={c.id} className="print-card flex flex-col items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md">{player.name} · Cartón #{c.card_index}</h2>
              <BingoCard numbers={c.numbers} drawn={new Set()} size="md" />
            </div>
          ))}
        </div>

        {cards.length > 1 && (
          <div className="no-print grid gap-gutter-md sm:grid-cols-2">
            {cards.map((c, i) => {
              const st = getPrizeStatus(c.numbers, game.drawn_numbers);
              return (
                <button
                  key={c.id}
                  onClick={() => setActive(i)}
                  className={`text-left rounded-xl p-gutter-md transition-colors ${
                    i === active
                      ? "bg-dark-surface-container-high border border-dark-tertiary"
                      : "bg-dark-surface-container-low border border-dark-outline-variant hover:bg-dark-surface-container"
                  }`}
                >
                  <div className="flex items-center justify-between font-body text-body-md">
                    <span className="font-label text-label-lg text-dark-on-surface">Cartón #{c.card_index}</span>
                    <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                      faltan {st.completeMissing}
                    </span>
                  </div>
                  <div className="mt-2 font-body text-body-sm text-dark-primary">
                    {st.complete
                      ? "¡BINGO!"
                      : st.bestLineMissing === 0
                        ? "¡Línea!"
                        : `Más cerca: línea a ${st.bestLineMissing}`}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <p className="no-print text-center font-body text-body-sm text-dark-on-surface-variant">
          Tus marcas se guardan en este dispositivo.
        </p>
      </div>
    </div>
  );
}

function CardPanel({
  card,
  drawn,
  game,
  manual,
  onToggle,
  autoMark,
}: {
  card: CardRow;
  drawn: Set<number>;
  game: Game;
  manual: Set<number>;
  onToggle: (n: number) => void;
  autoMark: boolean;
}) {
  const st = getPrizeStatus(card.numbers, game.drawn_numbers);
  const highlight = {
    rows: st.completedLines.filter((l) => l.kind === "row").map((l) => l.index),
    cols: st.completedLines.filter((l) => l.kind === "col").map((l) => l.index),
    diags: st.completedLines.filter((l) => l.kind === "diag").map((l) => l.index),
    corners: st.corners,
    full: st.complete,
  };

  const statusMsg = st.complete
    ? "¡BINGO! Cartón completo"
    : st.completedLines.length > 0
      ? "¡Línea completa!"
      : st.corners && game.prize_corners
        ? "¡4 esquinas!"
        : null;

  return (
    <section className="no-print rounded-xl border border-dark-tertiary bg-dark-surface-container-low p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-title-lg text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
            star
          </span>
          <h2 className="font-headline text-headline-md text-dark-on-surface">Cartón #{card.card_index}</h2>
        </div>
        <div className="rounded-full bg-dark-tertiary-container px-gutter-md py-1 font-body text-body-sm text-dark-on-tertiary-container border border-dark-tertiary">
          Faltan <span className="font-mono font-bold tabular-nums">{st.completeMissing}</span> para bingo
        </div>
      </div>

      {statusMsg && (
        <div className="animate-win-glow rounded-lg bg-dark-secondary-container px-gutter-md py-gutter-md text-center font-title text-title-md text-dark-on-secondary-container border border-dark-secondary">
          {statusMsg} — avisa al administrador
        </div>
      )}

      <div className="flex justify-center overflow-x-auto">
        <BingoCard
          numbers={card.numbers}
          drawn={autoMark ? drawn : new Set<number>()}
          marked={manual}
          onToggle={onToggle}
          size="md"
          highlightWins={highlight}
        />
      </div>

      <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs font-body text-body-sm text-dark-on-surface-variant">
        <span className="inline-flex items-center gap-gutter-xs">
          <span className="inline-block h-3 w-3 rounded-full bg-dark-primary border border-dark-tertiary" /> marcado
        </span>
        <span className="inline-flex items-center gap-gutter-xs">
          <span className="inline-block h-3 w-3 rounded-full bg-gold-accent border border-dark-tertiary" /> libre
        </span>
        <span className="inline-flex items-center gap-gutter-xs">
          <span className="inline-block h-3 w-3 rounded-sm bg-dark-surface-container border border-dark-outline-variant" /> pendiente
        </span>
      </div>

      <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs font-body text-body-sm text-dark-on-surface-variant">
        {game.prize_line && (
          <span>
            Línea: {st.bestLineMissing === 0 ? "completa" : `faltan ${st.bestLineMissing}`}
          </span>
        )}
        {game.prize_corners && (
          <span>
            Esquinas: {st.cornersMissing === 0 ? "completo" : `faltan ${st.cornersMissing}`}
          </span>
        )}
      </div>
    </section>
  );
}

function key(gameId: string, cardId: string) {
  return `bingo:${gameId}:${cardId}:marks`;
}

function statusLabel(s: Game["status"]) {
  return s === "lobby" ? "en espera" : s === "playing" ? "en juego" : "finalizada";
}
