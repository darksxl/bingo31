"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateCards } from "@/lib/bingo75";
import { hasPrize } from "@/lib/winCheck";
import {
  clearAdminSession,
  getAdminDb,
  requireAdmin,
  setAdminSession,
  verifyPin,
} from "@/lib/adminAuth";
import type { CardRow, Game, Player, WinnerRow } from "@/lib/types";

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  const pin = String(formData.get("pin") ?? "");
  const ok = await verifyPin(pin);
  if (!ok) return { error: "PIN incorrecto" };
  await setAdminSession();
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await clearAdminSession();
  redirect("/admin");
}

export async function createGameAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim() || "Bingo";
  const prize_line = formData.get("prize_line") === "on";
  const prize_corners = formData.get("prize_corners") === "on";
  const db = getAdminDb();
  const { data, error } = await db
    .from("games")
    .insert({ name, prize_line, prize_corners, status: "lobby" })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "No se pudo crear la partida");
  redirect(`/admin?game=${data.id}`);
}

export async function cloneRoundAction(
  sourceGameId: string,
  formData: FormData,
): Promise<void> {
  await requireAdmin();
  const db = getAdminDb();
  const [sourceRes, playersRes, cardsRes] = await Promise.all([
    db.from("games").select("*").eq("id", sourceGameId).single(),
    db
      .from("players")
      .select("id,name")
      .eq("game_id", sourceGameId)
      .order("created_at", { ascending: true }),
    db.from("cards").select("player_id").eq("game_id", sourceGameId),
  ]);
  const source = sourceRes.data as Game | null;
  if (!source) throw new Error("Ronda de origen no encontrada");
  const sourcePlayers = (playersRes.data as Pick<Player, "id" | "name">[]) ?? [];
  const sourceCards = (cardsRes.data as Pick<CardRow, "player_id">[]) ?? [];

  const counts = new Map<string, number>();
  for (const c of sourceCards) counts.set(c.player_id, (counts.get(c.player_id) ?? 0) + 1);
  const cleaned = sourcePlayers
    .map((p) => ({ name: p.name, count: counts.get(p.id) ?? 0 }))
    .filter((p) => p.count > 0);
  const total = cleaned.reduce((s, p) => s + p.count, 0);
  if (total === 0) throw new Error("La ronda de origen no tiene cartones");
  if (total > 200) throw new Error("Máximo 200 cartones por partida");

  const name = String(formData.get("name") ?? "").trim() || `${source.name} (copia)`;
  const { data: created, error: cErr } = await db
    .from("games")
    .insert({
      name,
      prize_line: source.prize_line,
      prize_corners: source.prize_corners,
      status: "lobby",
    })
    .select("id")
    .single();
  if (cErr || !created) throw new Error(cErr?.message ?? "No se pudo clonar la ronda");

  const { data: insertedPlayers, error: pErr } = await db
    .from("players")
    .insert(cleaned.map((p) => ({ game_id: created.id, name: p.name })))
    .select("id,name,token,game_id,created_at");
  if (pErr || !insertedPlayers) throw new Error(pErr?.message ?? "No se pudieron crear jugadores");

  const allCards = generateCards(total);
  const rows: { game_id: string; player_id: string; card_index: number; numbers: (number | null)[][] }[] = [];
  let offset = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const player = insertedPlayers[i] as Player;
    for (let c = 0; c < cleaned[i].count; c++) {
      rows.push({
        game_id: created.id,
        player_id: player.id,
        card_index: c + 1,
        numbers: allCards[offset++],
      });
    }
  }
  const { error: cardsErr } = await db.from("cards").insert(rows);
  if (cardsErr) throw new Error(cardsErr.message);

  revalidatePath("/admin");
  redirect(`/admin?game=${created.id}`);
}

export async function addPlayersAction(
  gameId: string,
  players: { name: string; count: number }[],
): Promise<{ error?: string }> {
  await requireAdmin();
  const cleaned = players
    .map((p) => ({ name: p.name.trim(), count: Math.max(0, Math.min(20, Math.floor(p.count || 0))) }))
    .filter((p) => p.name && p.count > 0);
  if (cleaned.length === 0) return { error: "Agrega al menos un jugador con cartones" };

  const db = getAdminDb();
  const { data: game, error: gErr } = await db
    .from("games")
    .select("id,status")
    .eq("id", gameId)
    .single();
  if (gErr || !game) return { error: "Partida no encontrada" };
  if (game.status === "finished") return { error: "La partida ya finalizó" };

  const total = cleaned.reduce((s, p) => s + p.count, 0);
  if (total > 200) return { error: "Máximo 200 cartones por partida" };

  const { data: insertedPlayers, error: pErr } = await db
    .from("players")
    .insert(cleaned.map((p) => ({ game_id: gameId, name: p.name })))
    .select("id,name,token,game_id,created_at");
  if (pErr || !insertedPlayers) return { error: pErr?.message ?? "No se pudieron crear jugadores" };

  const allCards = generateCards(total);
  const rows: { game_id: string; player_id: string; card_index: number; numbers: (number | null)[][] }[] = [];
  let offset = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const player = insertedPlayers[i] as Player;
    const count = cleaned[i].count;
    for (let c = 0; c < count; c++) {
      rows.push({
        game_id: gameId,
        player_id: player.id,
        card_index: c + 1,
        numbers: allCards[offset++],
      });
    }
  }

  const { error: cErr } = await db.from("cards").insert(rows);
  if (cErr) return { error: cErr.message };

  revalidatePath(`/admin`);
  revalidatePath(`/tablero/${gameId}`);
  return {};
}

export async function markNumberAction(gameId: string, num: number): Promise<{ error?: string }> {
  await requireAdmin();
  if (!Number.isInteger(num) || num < 1 || num > 75) return { error: "Número inválido" };
  const db = getAdminDb();
  const { data: game, error } = await db
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (error || !game) return { error: "Partida no encontrada" };
  const g = game as Game;
  if (g.status === "finished") return { error: "La partida ya finalizó" };
  if (g.drawn_numbers.includes(num)) return { error: "Ese número ya salió" };

  const drawn = [...g.drawn_numbers, num];
  const { error: uErr } = await db
    .from("games")
    .update({ drawn_numbers: drawn, current_number: num, status: "playing" })
    .eq("id", gameId);
  if (uErr) return { error: uErr.message };

  await detectWinners(db, g, drawn);
  revalidatePath(`/admin`);
  revalidatePath(`/tablero/${gameId}`);
  revalidatePath(`/jugar/${gameId}`);
  return {};
}

export async function undoLastNumberAction(gameId: string): Promise<{ error?: string }> {
  await requireAdmin();
  const db = getAdminDb();
  const { data: game, error } = await db
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (error || !game) return { error: "Partida no encontrada" };
  const g = game as Game;
  if (g.drawn_numbers.length === 0) return { error: "No hay números para deshacer" };
  const drawn = g.drawn_numbers.slice(0, -1);
  const current = drawn.length > 0 ? drawn[drawn.length - 1] : null;
  const { error: uErr } = await db
    .from("games")
    .update({ drawn_numbers: drawn, current_number: current })
    .eq("id", gameId);
  if (uErr) return { error: uErr.message };

  await reconcileWinners(db, g, drawn);
  revalidatePath(`/admin`);
  revalidatePath(`/tablero/${gameId}`);
  revalidatePath(`/jugar/${gameId}`);
  return {};
}

export async function setGameStatusAction(
  gameId: string,
  status: "lobby" | "playing" | "finished",
): Promise<{ error?: string }> {
  await requireAdmin();
  const db = getAdminDb();
  const { error } = await db.from("games").update({ status }).eq("id", gameId);
  if (error) return { error: error.message };
  revalidatePath(`/admin`);
  revalidatePath(`/tablero/${gameId}`);
  return {};
}

async function detectWinners(
  db: ReturnType<typeof getAdminDb>,
  game: Game,
  drawn: number[],
): Promise<void> {
  const { data: cards } = await db
    .from("cards")
    .select("id,player_id,numbers")
    .eq("game_id", game.id);
  if (!cards) return;
  const prizes: ("linea" | "esquinas" | "completo")[] = ["completo"];
  if (game.prize_line) prizes.push("linea");
  if (game.prize_corners) prizes.push("esquinas");

  const rows: { game_id: string; card_id: string; player_id: string; prize_type: string; detail: unknown }[] = [];
  for (const card of cards as Pick<CardRow, "id" | "player_id" | "numbers">[]) {
    for (const prize of prizes) {
      const res = hasPrize(card.numbers, drawn, prize);
      if (res.won) {
        rows.push({
          game_id: game.id,
          card_id: card.id,
          player_id: card.player_id,
          prize_type: prize,
          detail: res.detail,
        });
      }
    }
  }
  if (rows.length === 0) return;
  await db.from("winners").upsert(rows, { onConflict: "game_id,card_id,prize_type", ignoreDuplicates: true });
}

async function reconcileWinners(
  db: ReturnType<typeof getAdminDb>,
  game: Game,
  drawn: number[],
): Promise<void> {
  const { data: winners } = await db
    .from("winners")
    .select("id,card_id,prize_type")
    .eq("game_id", game.id);
  const { data: cards } = await db
    .from("cards")
    .select("id,numbers")
    .eq("game_id", game.id);
  if (!winners || !cards) return;
  const cardMap = new Map((cards as Pick<CardRow, "id" | "numbers">[]).map((c) => [c.id, c.numbers]));
  const toDelete: string[] = [];
  for (const w of winners as Pick<WinnerRow, "id" | "card_id" | "prize_type">[]) {
    const nums = cardMap.get(w.card_id);
    if (!nums) { toDelete.push(w.id); continue; }
    const res = hasPrize(nums, drawn, w.prize_type);
    if (!res.won) toDelete.push(w.id);
  }
  if (toDelete.length > 0) {
    await db.from("winners").delete().in("id", toDelete);
  }
}

export async function getAdminGameData(gameId: string) {
  await requireAdmin();
  const db = getAdminDb();
  const [gameRes, playersRes, cardsRes, winnersRes] = await Promise.all([
    db.from("games").select("*").eq("id", gameId).single(),
    db.from("players").select("*").eq("game_id", gameId).order("created_at", { ascending: true }),
    db.from("cards").select("*").eq("game_id", gameId).order("card_index", { ascending: true }),
    db.from("winners").select("*").eq("game_id", gameId).order("created_at", { ascending: true }),
  ]);
  return {
    game: (gameRes.data as Game) ?? null,
    players: (playersRes.data as Player[]) ?? [],
    cards: (cardsRes.data as CardRow[]) ?? [],
    winners: (winnersRes.data as WinnerRow[]) ?? [],
  };
}

export async function listGamesAction(): Promise<Game[]> {
  await requireAdmin();
  const db = getAdminDb();
  const { data } = await db.from("games").select("*").order("created_at", { ascending: false }).limit(20);
  return (data as Game[]) ?? [];
}
