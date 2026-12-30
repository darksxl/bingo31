"use client";

import { useEffect, useMemo, useState } from "react";
import { BingoCard } from "@/components/BingoCard";
import { formatBall } from "@/lib/bingo75";
import { getPrizeStatus } from "@/lib/winCheck";
import { useGameRealtime } from "@/lib/useGameRealtime";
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
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6">
      <header className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand">{game.name}</p>
            <h1 className="mt-1 text-2xl font-bold">Hola, {player.name}</h1>
            <p className="mt-1 text-sm text-muted">
              {cards.length} {cards.length === 1 ? "cartón" : "cartones"} · {statusLabel(game.status)}
            </p>
          </div>
          <div className="text-center">
            <div className="text-xs uppercase tracking-wide text-muted">Última bola</div>
            <div className="mt-1 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-2xl font-extrabold text-black shadow-sm">
              {game.current_number ?? "—"}
            </div>
            {game.current_number && (
              <div className="mt-1 text-xs font-semibold text-brand">
                {formatBall(game.current_number)}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div>
            <span className="text-xs uppercase tracking-wide text-muted">Últimas 5: </span>
            <span className="inline-flex gap-1 align-middle">
              {last5.length === 0 && <span className="text-sm text-muted">—</span>}
              {last5.map((n) => (
                <span
                  key={n}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-brand/10 px-1 text-sm font-bold text-brand"
                >
                  {n}
                </span>
              ))}
            </span>
          </div>
          <span className="text-sm text-muted">Salieron: {game.drawn_numbers.length}/75</span>
        </div>

        <label className="mt-4 flex items-center gap-3 text-sm">
          <button
            type="button"
            role="switch"
            aria-checked={autoMark}
            onClick={toggleAuto}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${autoMark ? "bg-brand" : "bg-black/20"}`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${autoMark ? "translate-x-6" : "translate-x-1"}`}
            />
          </button>
          <span>
            <span className="font-medium">Auto-marcar</span>
            <span className="text-muted"> (marca las bolas que salen automáticamente)</span>
          </span>
        </label>
      </header>

      {cards.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {cards.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setActive(i)}
              className={`tap rounded-full px-4 py-2 text-sm font-semibold ${i === active ? "bg-brand text-white" : "bg-white border border-black/10 hover:bg-black/5"}`}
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

      {cards.length > 1 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((c, i) => {
            const st = getPrizeStatus(c.numbers, game.drawn_numbers);
            return (
              <button
                key={c.id}
                onClick={() => setActive(i)}
                className="text-left rounded-xl bg-white p-3 border border-black/5 hover:border-brand/40"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">Cartón #{c.card_index}</span>
                  <span className="text-muted">faltan {st.completeMissing}</span>
                </div>
                <div className="mt-2 text-xs text-muted">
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

      <p className="text-center text-xs text-muted">Tus marcas se guardan en este dispositivo.</p>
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
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Cartón #{card.card_index}</h2>
        <div className="text-sm text-muted">
          Faltan <span className="font-semibold text-foreground">{st.completeMissing}</span> para bingo
        </div>
      </div>

      {statusMsg && (
        <div className="mt-3 rounded-xl bg-green-50 px-4 py-3 text-center text-base font-bold text-green-800">
          {statusMsg} — avisa al administrador
        </div>
      )}

      <div className="mt-4 flex justify-center overflow-x-auto">
        <BingoCard
          numbers={card.numbers}
          drawn={autoMark ? drawn : new Set<number>()}
          marked={manual}
          onToggle={onToggle}
          size="md"
          highlightWins={highlight}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span><span className="inline-block h-3 w-3 rounded bg-brand align-middle" /> marcado</span>
        <span><span className="inline-block h-3 w-3 rounded bg-accent align-middle" /> libre</span>
        <span><span className="inline-block h-3 w-3 rounded bg-background border border-black/10 align-middle" /> pendiente</span>
      </div>

      <div className="mt-3 text-sm text-muted">
        {game.prize_line && (
          <span className="mr-3">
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
