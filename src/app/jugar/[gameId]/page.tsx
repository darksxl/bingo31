import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { CardRow, Game, Player } from "@/lib/types";
import { PlayerView } from "./PlayerView";

export const instant = false;

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ p?: string }>;
}) {
  const { gameId } = await params;
  const { p: token } = await searchParams;
  if (!token) notFound();

  const db = getSupabaseAdmin();
  const [gameRes, playerRes] = await Promise.all([
    db.from("games").select("*").eq("id", gameId).single(),
    db.from("players").select("*").eq("game_id", gameId).eq("token", token).single(),
  ]);

  const game = gameRes.data as Game | null;
  const player = playerRes.data as Player | null;
  if (!game || !player) notFound();

  const { data: cards } = await db
    .from("cards")
    .select("*")
    .eq("game_id", gameId)
    .eq("player_id", player.id)
    .order("card_index", { ascending: true });

  return <PlayerView game={game} player={player} cards={(cards as CardRow[]) ?? []} />;
}
