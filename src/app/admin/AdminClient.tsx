"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { formatBall } from "@/lib/bingo75";
import { getPrizeStatus } from "@/lib/winCheck";
import { playBallSound, playWinSound, useSoundEnabled } from "@/lib/sound";
import type { CardRow, Game, Player, WinnerRow } from "@/lib/types";
import {
  addPlayersAction,
  cloneRoundAction,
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
const LETTER_COLORS = [
  "bg-bingo-b",
  "bg-bingo-i",
  "bg-bingo-n",
  "bg-bingo-g",
  "bg-bingo-o",
];

export function AdminClient({ authed, games, selected, origin }: Props) {
  if (!authed) return <Login />;
  return <Dashboard games={games} selected={selected} origin={origin} />;
}

function Login() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="min-h-screen flex flex-col bg-dark-surface">
      <div className="w-full h-1.5 bg-dark-tertiary" />
      <div className="flex flex-1 items-center justify-center px-gutter-lg py-gutter-xl">
        <form
          className="w-full max-w-sm rounded-xl bg-dark-surface-container-low border border-dark-tertiary p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          action={(fd) => {
            setError(null);
            start(async () => {
              const res = await loginAction(fd);
              if (res?.error) setError(res.error);
            });
          }}
        >
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-md text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-sm text-dark-tertiary uppercase">Bingo 75 · Nochevieja Nocturna</span>
          </div>
          <h1 className="font-headline text-headline-md text-dark-on-surface">Panel administrador</h1>
          <p className="font-body text-body-sm text-dark-on-surface-variant">Ingresa el PIN para continuar.</p>
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-dark-on-surface">PIN</span>
            <input
              name="pin"
              type="password"
              inputMode="numeric"
              className="w-full rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-2 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-tertiary focus:ring-2 focus:ring-dark-tertiary/20 focus:outline-none"
              placeholder="****"
              required
            />
          </label>
          {error && <p className="font-body text-body-sm text-dark-error">{error}</p>}
          <button
            disabled={pending}
            className="tap w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full bg-dark-primary text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors disabled:opacity-60"
          >
            {pending ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Dashboard({ games, selected, origin }: Omit<Props, "authed">) {
  return (
    <div className="min-h-screen flex flex-col bg-dark-surface">
      <div className="w-full h-1.5 bg-dark-tertiary" />

      <header className="w-full max-w-6xl mx-auto px-gutter-lg pt-gutter-lg pb-gutter-md">
        <div className="relative w-full rounded-xl overflow-hidden border border-dark-tertiary shadow-sm festive-banner">
          <div className="px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-dark-tertiary-container text-dark-on-tertiary-container flex items-center justify-center shadow-sm border border-dark-tertiary">
                <span className="material-symbols-outlined text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                  auto_awesome
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-tertiary uppercase">BINGO 75 · EDICIÓN NOCHEVIEJA NOCTURNA</span>
                <h1 className="font-headline text-display-lg-mobile sm:text-headline-lg text-dark-on-surface">Panel administrador</h1>
              </div>
            </div>

            <form action={logoutAction}>
              <button className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-tertiary text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
                <span>Salir</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-lg pb-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <CreateGame games={games} />
          <GameList games={games} selectedId={selected?.game.id ?? null} />
        </aside>

        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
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
            <div className="rounded-xl border border-dashed border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg font-body text-body-md text-dark-on-surface-variant">
              Crea una ronda o selecciona una existente para empezar.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function CreateGame({ games }: { games: Game[] }) {
  const [pending, start] = useTransition();
  const [cloneFrom, setCloneFrom] = useState("");
  return (
    <article className="bg-dark-surface-container-low border border-dark-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-title-lg text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
          celebration
        </span>
        <h2 className="font-title text-title-lg text-dark-on-surface">Nueva ronda</h2>
      </header>

      {games.length > 0 && (
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-lg text-dark-on-surface">Clonar jugadores de</span>
          <select
            value={cloneFrom}
            onChange={(e) => setCloneFrom(e.target.value)}
            className="w-full rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-2 font-body text-body-md text-dark-on-surface focus:border-dark-tertiary focus:ring-2 focus:ring-dark-tertiary/20 focus:outline-none"
          >
            <option value="">Ninguna (ronda vacía)</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <span className="font-body text-body-sm text-dark-on-surface-variant">
            Nuevos enlaces y cartones; los de la ronda original dejarán de servir.
          </span>
        </label>
      )}

      <form
        className="flex flex-col gap-gutter-md"
        action={(fd) =>
          start(async () => {
            if (cloneFrom) await cloneRoundAction(cloneFrom, fd);
            else await createGameAction(fd);
          })
        }
      >
        <label className="flex flex-col gap-gutter-xs w-full">
          <span className="font-label text-label-lg text-dark-on-surface">Nombre</span>
          <input
            name="name"
            defaultValue={`Bingo ${new Date().toLocaleDateString("es")}`}
            className="w-full rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-2 font-body text-body-md text-dark-on-surface focus:border-dark-tertiary focus:ring-2 focus:ring-dark-tertiary/20 focus:outline-none"
          />
        </label>

        {!cloneFrom && (
          <div className="flex flex-col gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input type="checkbox" name="prize_line" className="rounded-sm border-dark-outline-variant bg-dark-surface-container text-dark-primary focus:ring-dark-tertiary" />
              <span className="font-body text-body-md text-dark-on-surface">Premio por línea</span>
            </label>
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
              <input type="checkbox" name="prize_corners" className="rounded-sm border-dark-outline-variant bg-dark-surface-container text-dark-primary focus:ring-dark-tertiary" />
              <span className="font-body text-body-md text-dark-on-surface">Premio por 4 esquinas</span>
            </label>
          </div>
        )}

        <p className="font-body text-body-sm text-dark-on-surface-variant">El cartón completo siempre está activo.</p>

        <button
          disabled={pending}
          className="tap w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full bg-dark-primary text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors disabled:opacity-60"
        >
          {pending ? "Creando..." : cloneFrom ? "Clonar ronda" : "Crear ronda"}
        </button>
      </form>
    </article>
  );
}

function GameList({ games, selectedId }: { games: Game[]; selectedId: string | null }) {
  return (
    <article className="bg-dark-surface-container-low border border-dark-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex items-center justify-between">
        <h2 className="font-title text-title-lg text-dark-on-surface">Rondas</h2>
        <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">{games.length} total</span>
      </header>
      <div className="flex flex-col gap-gutter-sm">
        {games.length === 0 && <p className="font-body text-body-sm text-dark-on-surface-variant">No hay rondas.</p>}
        {games.map((g) => (
          <a
            key={g.id}
            href={`/admin?game=${g.id}`}
            className={`block rounded-lg p-gutter-md transition-colors ${selectedId === g.id
              ? "bg-dark-primary-soft border border-dark-tertiary"
              : "bg-dark-surface-container border border-dark-outline-variant hover:bg-dark-surface-container-high"
              }`}
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-dark-on-primary-soft">{g.name}</span>
              <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
                {statusLabel(g.status)} · {g.drawn_numbers.length} bolas
              </span>
            </div>
          </a>
        ))}
      </div>
    </article>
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
    <article className="bg-dark-surface-container-low border border-dark-tertiary rounded-xl p-gutter-lg shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-dark-on-surface">{game.name}</h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-dark-secondary-container text-dark-on-secondary-container font-label text-label-sm">
            {statusLabel(game.status)}
          </span>
        </div>
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Estado: {statusLabel(game.status)} · Premios: completo{game.prize_line ? " + línea" : ""}
          {game.prize_corners ? " + 4 esquinas" : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <a
          href={`/admin/print?game=${game.id}`}
          target="_blank"
          rel="noreferrer"
          className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">print</span>
          <span>Imprimir cartones</span>
        </a>
        <button
          onClick={shareBoard}
          className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">content_copy</span>
          <span>Copiar link tablero</span>
        </button>
        {game.status !== "finished" ? (
          <button
            disabled={pending}
            onClick={() => start(async () => { await setGameStatusAction(game.id, "finished"); })}
            className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-secondary-container hover:text-dark-on-secondary-container transition-colors disabled:opacity-60"
          >
            Finalizar ronda
          </button>
        ) : (
          <button
            disabled={pending}
            onClick={() => start(async () => { await setGameStatusAction(game.id, "lobby"); })}
            className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors disabled:opacity-60"
          >
            Reabrir
          </button>
        )}
      </div>
      {msg && <p className="w-full font-body text-body-sm text-dark-primary">{msg}</p>}
    </article>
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
    <article className="bg-dark-surface-container-low border border-dark-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex flex-col gap-gutter-xs">
        <h2 className="font-title text-title-lg text-dark-on-surface">Jugadores y cartones</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Define quién juega y cuántos cartones. Cada jugador recibe un enlace único para su celular.
        </p>
      </header>

      {players.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-dark-outline-variant">
                <th className="py-2 pr-gutter-md font-label text-label-sm text-dark-on-surface-variant">Jugador</th>
                <th className="py-2 px-gutter-md font-label text-label-sm text-dark-on-surface-variant">Cartones</th>
                <th className="py-2 pl-gutter-md font-label text-label-sm text-dark-on-surface-variant">Enlace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-outline-variant">
              {players.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-gutter-md font-body text-body-md text-dark-on-surface">{p.name}</td>
                  <td className="py-3 px-gutter-md font-mono text-mono-sm text-dark-on-surface tabular-nums">
                    {cardsByPlayer.get(p.id) ?? 0}
                  </td>
                  <td className="py-3 pl-gutter-md">
                    <button
                      onClick={() => copyLink(p)}
                      className="tap inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-dark-primary-soft text-dark-on-primary-soft font-label text-label-sm hover:bg-dark-primary-container transition-colors"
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

      <div className="pt-gutter-sm border-t border-dark-outline-variant flex flex-col gap-gutter-sm">
        <h3 className="font-label text-label-lg text-dark-on-surface">Agregar jugadores</h3>
        <div className="flex flex-col gap-gutter-sm">
          {rows.map((row, i) => (
            <div key={i} className="grid grid-cols-12 gap-gutter-sm items-center">
              <input
                value={row.name}
                onChange={(e) => update(i, "name", e.target.value)}
                placeholder="Nombre (ej. Tía Marta)"
                className="col-span-9 rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-md py-2 font-body text-body-md text-dark-on-surface placeholder:text-dark-on-surface-variant focus:border-dark-tertiary focus:ring-2 focus:ring-dark-tertiary/20 focus:outline-none"
              />
              <input
                value={row.count}
                onChange={(e) => update(i, "count", e.target.value)}
                type="number"
                min={1}
                max={20}
                aria-label="Cantidad de cartones"
                className="col-span-2 rounded-md bg-dark-surface-container border border-dark-outline-variant px-gutter-sm py-2 font-mono text-mono-sm text-dark-on-surface text-center tabular-nums focus:border-dark-tertiary focus:ring-2 focus:ring-dark-tertiary/20 focus:outline-none"
              />
              <button
                onClick={() => remove(i)}
                aria-label="Eliminar fila"
                className="col-span-1 inline-flex items-center justify-center w-9 h-9 rounded-full text-dark-on-surface-variant hover:bg-dark-secondary-container hover:text-dark-on-secondary-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          <button
            onClick={addRow}
            className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>Agregar fila</span>
          </button>
          <button
            onClick={submit}
            disabled={pending}
            className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2 rounded-full bg-dark-primary text-dark-on-primary font-label text-label-lg shadow-sm hover:bg-dark-primary-container hover:text-dark-on-primary-container transition-colors disabled:opacity-60"
          >
            {pending ? "Generando..." : "Generar cartones y enlaces"}
          </button>
        </div>
        {err && <p className="font-body text-body-sm text-dark-error">{err}</p>}
        {msg && <p className="font-body text-body-sm text-dark-primary">{msg}</p>}
      </div>
    </article>
  );
}

function Bolillero({ game }: { game: Game }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const sound = useSoundEnabled();
  const prevBall = useRef(game.current_number);
  const drawn = useMemo(() => new Set(game.drawn_numbers), [game.drawn_numbers]);
  const last5 = game.drawn_numbers.slice(-5).reverse();

  useEffect(() => {
    if (game.current_number && game.current_number !== prevBall.current && sound.enabled) {
      playBallSound();
    }
    prevBall.current = game.current_number;
  }, [game.current_number, sound.enabled]);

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
    <article className="bg-dark-surface-container-low border border-dark-tertiary rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-lg text-dark-on-surface">Bolillero (marcado manual)</h2>
          <p className="font-body text-body-sm text-dark-on-surface-variant">
            Toca la bola que salió en la bolera física. Se actualiza en vivo para todos.
          </p>
        </div>

        <div className="flex items-center gap-gutter-lg">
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
          <div className="flex flex-col items-center gap-1">
            <span className="font-label text-label-sm text-dark-on-surface-variant uppercase">Última bola</span>
            <div className="flex flex-col items-center">
              <span className="w-3.5 h-1 rounded-t-sm bg-dark-tertiary" />
              <div
                key={game.current_number ?? "none"}
                className="animate-ball-pop w-14 h-14 rounded-full bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary shadow-sm flex items-center justify-center"
              >
                <span className="font-mono text-mono-ball tabular-nums">{game.current_number ?? "—"}</span>
              </div>
            </div>
            <span className="font-mono text-mono-sm text-dark-tertiary tabular-nums">
              {game.current_number ? formatBall(game.current_number) : "—"}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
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
        </div>
      </header>

      <div className="flex flex-col gap-gutter-xs overflow-x-auto py-gutter-xs">
        {LETTERS.map((letter, li) => {
          const [lo, hi] = RANGES[li];
          const nums = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
          return (
            <div
              key={letter}
              className="grid gap-1.5 min-w-[640px]"
              style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
            >
              <div className={`h-9 rounded-md ${LETTER_COLORS[li]} text-on-bingo-badge flex items-center justify-center shadow-sm`}>
                <span className="font-headline text-label-lg">{letter}</span>
              </div>
              {nums.map((n) => {
                const isDrawn = drawn.has(n);
                const isCurrent = game.current_number === n;
                let cls = "h-9 rounded-md bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-high font-mono text-mono-sm tabular-nums flex items-center justify-center";
                if (isCurrent) {
                  cls = "h-9 rounded-full bg-gold-accent text-on-gold-accent border-2 border-dark-tertiary font-mono text-mono-sm tabular-nums flex items-center justify-center shadow-sm";
                } else if (isDrawn) {
                  cls = "h-9 rounded-full bg-dark-primary text-dark-on-primary border border-dark-tertiary font-mono text-mono-sm tabular-nums flex items-center justify-center";
                }
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => toggle(n)}
                    disabled={pending || game.status === "finished"}
                    className={`${cls} transition-colors disabled:opacity-60`}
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

      <footer className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
        <button
          onClick={undo}
          disabled={pending || game.drawn_numbers.length === 0}
          className="tap inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface font-label text-label-lg hover:bg-dark-surface-container-high transition-colors disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">undo</span>
          <span>Deshacer última</span>
        </button>
        <span className="font-body text-body-sm text-dark-on-surface-variant tabular-nums">
          Salieron: {game.drawn_numbers.length} / 75
        </span>
        {err && <span className="font-body text-body-sm text-dark-error">{err}</span>}
      </footer>
    </article>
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
    <article className="bg-dark-surface-container-low border border-dark-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <header className="flex flex-col gap-gutter-xs">
        <h2 className="font-title text-title-lg text-dark-on-surface">Radar (casi ganan)</h2>
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Cartones a 1-3 números de ganar. Se recalcula con cada bolilla.
        </p>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-dark-outline-variant">
              <th className="py-2 pr-gutter-md font-label text-label-sm text-dark-on-surface-variant">Jugador</th>
              <th className="py-2 px-gutter-md font-label text-label-sm text-dark-on-surface-variant">Cartón</th>
              <th className="py-2 px-gutter-md font-label text-label-sm text-dark-on-surface-variant">Completo (faltan)</th>
              {game.prize_line && <th className="py-2 px-gutter-md font-label text-label-sm text-dark-on-surface-variant">Línea</th>}
              {game.prize_corners && <th className="py-2 pl-gutter-md font-label text-label-sm text-dark-on-surface-variant">Esquinas</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-outline-variant">
            {almost.length === 0 && (
              <tr>
                <td colSpan={5} className="py-4 font-body text-body-sm text-dark-on-surface-variant">
                  Aún no hay cartones cerca.
                </td>
              </tr>
            )}
            {almost.slice(0, 30).map((r) => (
              <tr key={r.card.id}>
                <td className="py-3 pr-gutter-md font-body text-body-md text-dark-on-surface">{r.player}</td>
                <td className="py-3 px-gutter-md font-mono text-mono-sm text-dark-on-surface tabular-nums">#{r.card.card_index}</td>
                <td className="py-3 px-gutter-md">
                  <Badge
                    ok={r.complete}
                    warn={r.completeMissing === 1}
                    text={r.complete ? "BINGO" : `${r.completeMissing}`}
                  />
                </td>
                {game.prize_line && (
                  <td className="py-3 px-gutter-md">
                    <Badge
                      ok={wonKeys.has(`${r.card.id}:linea`) || r.bestLineMissing === 0}
                      warn={r.bestLineMissing === 1}
                      text={r.bestLineMissing === 0 ? "LÍNEA" : `faltan ${r.bestLineMissing}`}
                    />
                  </td>
                )}
                {game.prize_corners && (
                  <td className="py-3 pl-gutter-md">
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
    </article>
  );
}

function Badge({ ok, warn, text }: { ok: boolean; warn: boolean; text: string }) {
  const cls = ok
    ? "bg-dark-secondary-container text-dark-on-secondary-container"
    : warn
      ? "bg-dark-tertiary-container text-dark-on-tertiary-container border border-dark-tertiary"
      : "bg-dark-surface-container text-dark-on-surface";
  return <span className={`inline-flex rounded-full px-2.5 py-1 font-label text-label-sm ${cls}`}>{text}</span>;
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
  const sound = useSoundEnabled();
  const prevCount = useRef(winners.length);
  useEffect(() => {
    if (winners.length > prevCount.current && sound.enabled) playWinSound();
    prevCount.current = winners.length;
  }, [winners.length, sound.enabled]);
  return (
    <article className={`bg-dark-surface-container-low border border-dark-tertiary rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-xs ${winners.length > 0 ? "animate-win-glow" : ""}`}>
      <div className="flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-title-lg text-dark-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
          emoji_events
        </span>
        <h2 className="font-title text-title-lg text-dark-on-surface">Ganadores detectados</h2>
      </div>
      <p className="font-body text-body-sm text-dark-on-surface-variant">
        Se detectan automáticamente según las bolas marcadas. Confírmalos en voz alta.
      </p>
      <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
        {winners.length === 0 && (
          <p className="font-body text-body-sm text-dark-on-surface-variant">Sin ganadores todavía.</p>
        )}
        {winners.map((w) => (
          <div
            key={w.id}
            className="flex items-center justify-between rounded-lg bg-dark-primary-soft border border-dark-tertiary px-gutter-md py-gutter-sm"
          >
            <div className="font-body text-body-md text-dark-on-primary-soft">
              <span className="font-semibold">{name(w.player_id)}</span>
              <span className="text-dark-on-surface-variant"> · cartón #{cardIndex(w.card_id)}</span>
            </div>
            <span className="rounded-full bg-dark-tertiary-container px-2.5 py-1 font-label text-label-sm text-dark-on-tertiary-container uppercase">
              {prizeLabel(w.prize_type)}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function statusLabel(s: Game["status"]) {
  return s === "lobby" ? "En espera" : s === "playing" ? "En juego" : "Finalizada";
}
function prizeLabel(p: WinnerRow["prize_type"]) {
  return p === "linea" ? "Línea" : p === "esquinas" ? "4 esquinas" : "Bingo completo";
}
