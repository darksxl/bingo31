"use client";

import { useMemo, useState, useTransition } from "react";
import { formatBall } from "@/lib/bingo75";
import { getPrizeStatus } from "@/lib/winCheck";
import type { CardRow, Game, Player, WinnerRow } from "@/lib/types";
import {
  addPlayersAction,
  createGameAction,
  loginAction,
  logoutAction,
  markNumberAction,
  setGameStatusAction,
  undoLastNumberAction,
} from "./actions";

type Props = {
  authed: boolean;
  games: Game[];
  selected: {
    game: Game;
    players: Player[];
    cards: CardRow[];
    winners: WinnerRow[];
  } | null;
  origin: string;
};

const LETTERS = ["B", "I", "N", "G", "O"] as const;
const RANGES: [number, number][] = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
];

export function AdminClient({ authed, games, selected, origin }: Props) {
  if (!authed) return <Login />;
  return <Dashboard games={games} selected={selected} origin={origin} />;
}

function Login() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <form
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm border border-black/5"
        action={(fd) => {
          setError(null);
          start(async () => {
            const res = await loginAction(fd);
            if (res?.error) setError(res.error);
          });
        }}
      >
        <h1 className="text-2xl font-bold">Panel administrador</h1>
        <p className="mt-2 text-sm text-muted">Ingresa el PIN para continuar.</p>
        <label className="mt-6 block text-sm font-medium">PIN</label>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          className="mt-2 w-full rounded-lg border border-black/10 px-3 py-3 text-lg"
          placeholder="****"
          required
        />
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
        <button
          disabled={pending}
          className="tap mt-6 w-full rounded-full bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}

function Dashboard({ games, selected, origin }: Omit<Props, "authed">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">Bingo 75</p>
          <h1 className="text-2xl font-bold">Panel administrador</h1>
        </div>
        <form action={logoutAction}>
          <button className="tap rounded-full border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
            Salir
          </button>
        </form>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-6">
          <CreateGame />
          <GameList games={games} selectedId={selected?.game.id ?? null} />
        </div>
        <div className="flex flex-col gap-6">
          {selected ? (
            <>
              <GameHeader game={selected.game} />
              <PlayersSetup
                game={selected.game}
                players={selected.players}
                cards={selected.cards}
                origin={origin}
              />
              <Bolillero game={selected.game} />
              <Radar
                game={selected.game}
                players={selected.players}
                cards={selected.cards}
                winners={selected.winners}
              />
              <WinnersPanel
                players={selected.players}
                cards={selected.cards}
                winners={selected.winners}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-muted">
              Crea una ronda o selecciona una existente para empezar.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreateGame() {
  const [pending, start] = useTransition();
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <h2 className="text-lg font-semibold">Nueva ronda</h2>
      <form
        className="mt-4 flex flex-col gap-3"
        action={(fd) => start(async () => { await createGameAction(fd); })}
      >
        <label className="text-sm">
          <span className="font-medium">Nombre</span>
          <input
            name="name"
            defaultValue={`Bingo ${new Date().toLocaleDateString("es")}`}
            className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="prize_line" className="h-4 w-4" /> Premio por línea
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="prize_corners" className="h-4 w-4" /> Premio por 4 esquinas
        </label>
        <p className="text-xs text-muted">El cartón completo siempre está activo.</p>
        <button
          disabled={pending}
          className="tap rounded-full bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "Creando..." : "Crear ronda"}
        </button>
      </form>
    </section>
  );
}

function GameList({ games, selectedId }: { games: Game[]; selectedId: string | null }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <h2 className="text-lg font-semibold">Rondas</h2>
      <div className="mt-3 flex flex-col gap-2">
        {games.length === 0 && <p className="text-sm text-muted">No hay rondas.</p>}
        {games.map((g) => (
          <a
            key={g.id}
            href={`/admin?game=${g.id}`}
            className={`rounded-lg border px-3 py-2 text-sm ${selectedId === g.id ? "border-brand bg-brand/5" : "border-black/10 hover:bg-black/5"}`}
          >
            <div className="font-medium">{g.name}</div>
            <div className="text-xs text-muted">
              {statusLabel(g.status)} · {g.drawn_numbers.length} bolas
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function GameHeader({ game }: { game: Game }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const shareBoard = async () => {
    const url = `${window.location.origin}/tablero/${game.id}`;
    await navigator.clipboard.writeText(url);
    setMsg("Link del tablero copiado");
    setTimeout(() => setMsg(null), 2000);
  };
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{game.name}</h2>
          <p className="mt-1 text-sm text-muted">
            Estado: <span className="font-medium text-foreground">{statusLabel(game.status)}</span>
            {" · "}Premios: completo{game.prize_line ? " + línea" : ""}
            {game.prize_corners ? " + 4 esquinas" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={shareBoard}
            className="tap rounded-full border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5"
          >
            Copiar link tablero
          </button>
          {game.status !== "finished" ? (
            <button
              disabled={pending}
              onClick={() => start(async () => { await setGameStatusAction(game.id, "finished"); })}
              className="tap rounded-full border border-danger/30 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/5 disabled:opacity-60"
            >
              Finalizar ronda
            </button>
          ) : (
            <button
              disabled={pending}
              onClick={() => start(async () => { await setGameStatusAction(game.id, "lobby"); })}
              className="tap rounded-full border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-60"
            >
              Reabrir
            </button>
          )}
        </div>
      </div>
      {msg && <p className="mt-3 text-sm text-brand">{msg}</p>}
    </section>
  );
}

type PlayerRowInput = { name: string; count: string };
const initialRows = (): PlayerRowInput[] => [
  { name: "", count: "1" },
  { name: "", count: "1" },
  { name: "", count: "1" },
];

function PlayersSetup({
  game,
  players,
  cards,
  origin,
}: {
  game: Game;
  players: Player[];
  cards: CardRow[];
  origin: string;
}) {
  const [rows, setRows] = useState<PlayerRowInput[]>(initialRows);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const cardsByPlayer = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of cards) m.set(c.player_id, (m.get(c.player_id) ?? 0) + 1);
    return m;
  }, [cards]);

  const addRow = () => setRows((r) => [...r, { name: "", count: "1" }]);
  const update = (i: number, field: keyof PlayerRowInput, value: string) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));
  const remove = (i: number) => setRows((r) => r.filter((_, idx) => idx !== i));

  const submit = () => {
    setMsg(null);
    setErr(null);
    const payload = rows.map((r) => ({
      name: r.name,
      count: parseInt(r.count || "0", 10),
    }));
    start(async () => {
      const res = await addPlayersAction(game.id, payload);
      if (res?.error) { setErr(res.error); return; }
      setMsg("Jugadores y cartones generados.");
      setRows(initialRows());
    });
  };

  const copyLink = async (p: Player) => {
    const base = origin || window.location.origin;
    const url = `${base}/jugar/${game.id}?p=${p.token}`;
    const text = `Hola ${p.name}! Tus cartones de bingo: ${url}`;
    await navigator.clipboard.writeText(text);
    setMsg(`Link copiado para ${p.name}`);
    setTimeout(() => setMsg(null), 2000);
  };

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <h2 className="text-lg font-semibold">Jugadores y cartones</h2>
      <p className="mt-1 text-sm text-muted">
        Define quién juega y cuántos cartones. Cada jugador recibe un enlace único para su celular.
      </p>

      {players.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left text-muted">
                <th className="py-2 pr-3 font-medium">Jugador</th>
                <th className="py-2 pr-3 font-medium">Cartones</th>
                <th className="py-2 font-medium">Enlace</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} className="border-b border-black/5">
                  <td className="py-2 pr-3 font-medium">{p.name}</td>
                  <td className="py-2 pr-3">{cardsByPlayer.get(p.id) ?? 0}</td>
                  <td className="py-2">
                    <button
                      onClick={() => copyLink(p)}
                      className="tap rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/20"
                    >
                      Copiar link WhatsApp
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-5 border-t border-black/10 pt-4">
        <h3 className="text-sm font-semibold">Agregar jugadores</h3>
        <div className="mt-3 flex flex-col gap-2">
          {rows.map((row, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={row.name}
                onChange={(e) => update(i, "name", e.target.value)}
                placeholder="Nombre (ej. Tía Marta)"
                className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm"
              />
              <input
                value={row.count}
                onChange={(e) => update(i, "count", e.target.value)}
                type="number"
                min={1}
                max={20}
                className="w-24 rounded-lg border border-black/10 px-3 py-2 text-sm"
                placeholder="Cant."
              />
              <button
                onClick={() => remove(i)}
                className="tap rounded-lg px-2 text-muted hover:bg-black/5"
                aria-label="Quitar"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={addRow}
            className="tap rounded-full border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5"
          >
            + Agregar fila
          </button>
          <button
            onClick={submit}
            disabled={pending}
            className="tap rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {pending ? "Generando..." : "Generar cartones y enlaces"}
          </button>
        </div>
        {err && <p className="mt-2 text-sm text-danger">{err}</p>}
        {msg && <p className="mt-2 text-sm text-brand">{msg}</p>}
      </div>
    </section>
  );
}

function Bolillero({ game }: { game: Game }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const drawn = useMemo(() => new Set(game.drawn_numbers), [game.drawn_numbers]);
  const last5 = game.drawn_numbers.slice(-5).reverse();

  const toggle = (n: number) => {
    setErr(null);
    if (drawn.has(n)) {
      if (game.drawn_numbers[game.drawn_numbers.length - 1] !== n) {
        setErr("Para corregir, usa 'Deshacer última' (solo la última bolilla).");
        return;
      }
      start(async () => {
        const res = await undoLastNumberAction(game.id);
        if (res?.error) setErr(res.error);
      });
      return;
    }
    start(async () => {
      const res = await markNumberAction(game.id, n);
      if (res?.error) setErr(res.error);
    });
  };

  const undo = () => {
    setErr(null);
    start(async () => {
      const res = await undoLastNumberAction(game.id);
      if (res?.error) setErr(res.error);
    });
  };

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Bolillero (marcado manual)</h2>
          <p className="mt-1 text-sm text-muted">
            Toca la bola que salió en la bolera física. Se actualiza en vivo para todos.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-xs uppercase tracking-wide text-muted">Última bola</div>
            <div className="mt-1 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-2xl font-extrabold text-black shadow-sm">
              {game.current_number ? game.current_number : "—"}
            </div>
            {game.current_number && (
              <div className="mt-1 text-xs font-semibold text-brand">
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
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand"
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <div className="inline-grid min-w-[520px] grid-cols-[auto_repeat(15,minmax(0,1fr))] gap-1">
          {LETTERS.map((letter, li) => {
            const [lo, hi] = RANGES[li];
            const nums = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
            return (
              <div key={letter} className="contents">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-sm font-extrabold text-white">
                  {letter}
                </div>
                {nums.map((n) => {
                  const isDrawn = drawn.has(n);
                  const isCurrent = game.current_number === n;
                  const color = isCurrent
                    ? "bg-accent text-black ring-2 ring-brand"
                    : isDrawn
                      ? "bg-brand text-white"
                      : "bg-background text-foreground hover:bg-black/10";
                  return (
                    <button
                      key={n}
                      onClick={() => toggle(n)}
                      disabled={pending || game.status === "finished"}
                      className={`tap flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors disabled:opacity-60 ${color}`}
                      title={formatBall(n)}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={undo}
          disabled={pending || game.drawn_numbers.length === 0}
          className="tap rounded-full border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
        >
          Deshacer última
        </button>
        <span className="text-sm text-muted">Salieron: {game.drawn_numbers.length} / 75</span>
        {err && <span className="text-sm text-danger">{err}</span>}
      </div>
    </section>
  );
}

function Radar({
  game,
  players,
  cards,
  winners,
}: {
  game: Game;
  players: Player[];
  cards: CardRow[];
  winners: WinnerRow[];
}) {
  const rows = useMemo(() => {
    const nameById = new Map(players.map((p) => [p.id, p.name]));
    return cards
      .map((card) => ({
        card,
        player: nameById.get(card.player_id) ?? "?",
        ...getPrizeStatus(card.numbers, game.drawn_numbers),
      }))
      .sort((a, b) => a.completeMissing - b.completeMissing || a.bestLineMissing - b.bestLineMissing);
  }, [cards, game.drawn_numbers, players]);

  const wonKeys = new Set(winners.map((w) => `${w.card_id}:${w.prize_type}`));
  const almost = rows.filter(
    (r) =>
      r.completeMissing <= 3 ||
      (game.prize_line && r.bestLineMissing <= 1) ||
      (game.prize_corners && r.cornersMissing <= 1),
  );

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <h2 className="text-lg font-semibold">Radar (casi ganan)</h2>
      <p className="mt-1 text-sm text-muted">
        Cartones a 1-3 números de ganar. Se recalcula con cada bolilla.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left text-muted">
              <th className="py-2 pr-3 font-medium">Jugador</th>
              <th className="py-2 pr-3 font-medium">Cartón</th>
              <th className="py-2 pr-3 font-medium">Completo (faltan)</th>
              {game.prize_line && <th className="py-2 pr-3 font-medium">Línea</th>}
              {game.prize_corners && <th className="py-2 pr-3 font-medium">Esquinas</th>}
            </tr>
          </thead>
          <tbody>
            {almost.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-muted">
                  Aún no hay cartones cerca.
                </td>
              </tr>
            )}
            {almost.slice(0, 30).map((r) => (
              <tr key={r.card.id} className="border-b border-black/5">
                <td className="py-2 pr-3 font-medium">{r.player}</td>
                <td className="py-2 pr-3">#{r.card.card_index}</td>
                <td className="py-2 pr-3">
                  <Badge
                    ok={r.complete}
                    warn={r.completeMissing === 1}
                    text={r.complete ? "BINGO" : `${r.completeMissing}`}
                  />
                </td>
                {game.prize_line && (
                  <td className="py-2 pr-3">
                    <Badge
                      ok={wonKeys.has(`${r.card.id}:linea`) || r.bestLineMissing === 0}
                      warn={r.bestLineMissing === 1}
                      text={r.bestLineMissing === 0 ? "LÍNEA" : `faltan ${r.bestLineMissing}`}
                    />
                  </td>
                )}
                {game.prize_corners && (
                  <td className="py-2 pr-3">
                    <Badge
                      ok={wonKeys.has(`${r.card.id}:esquinas`) || r.cornersMissing === 0}
                      warn={r.cornersMissing === 1}
                      text={r.cornersMissing === 0 ? "ESQUINAS" : `faltan ${r.cornersMissing}`}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Badge({ ok, warn, text }: { ok: boolean; warn: boolean; text: string }) {
  const cls = ok
    ? "bg-green-100 text-green-800"
    : warn
      ? "bg-amber-100 text-amber-800"
      : "bg-black/5 text-foreground";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {text}
    </span>
  );
}

function WinnersPanel({
  players,
  cards,
  winners,
}: {
  players: Player[];
  cards: CardRow[];
  winners: WinnerRow[];
}) {
  const name = (playerId: string) => players.find((p) => p.id === playerId)?.name ?? "?";
  const cardIndex = (cardId: string) => cards.find((c) => c.id === cardId)?.card_index ?? "?";
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm border border-black/5">
      <h2 className="text-lg font-semibold">Ganadores detectados</h2>
      <p className="mt-1 text-sm text-muted">
        Se detectan automáticamente según las bolas marcadas. Confírmalos en voz alta.
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {winners.length === 0 && <p className="text-sm text-muted">Sin ganadores todavía.</p>}
        {winners.map((w) => (
          <div
            key={w.id}
            className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2 text-sm"
          >
            <div>
              <span className="font-semibold">{name(w.player_id)}</span>
              <span className="text-muted"> · cartón #{cardIndex(w.card_id)}</span>
            </div>
            <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-800 uppercase">
              {prizeLabel(w.prize_type)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function statusLabel(s: Game["status"]) {
  return s === "lobby" ? "En espera" : s === "playing" ? "En juego" : "Finalizada";
}
function prizeLabel(p: WinnerRow["prize_type"]) {
  return p === "linea" ? "Línea" : p === "esquinas" ? "4 esquinas" : "Bingo completo";
}
