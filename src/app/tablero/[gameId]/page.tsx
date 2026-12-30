import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Game, WinnerRow, Player } from "@/lib/types";
import { BoardView } from "./BoardView";

export const instant = false;

export default async function BoardPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const db = getSupabaseAdmin();
  const [gameRes, winnersRes, playersRes] = await Promise.all([
    db.from("games").select("*").eq("id", gameId).single(),
    db.from("winners").select("*").eq("game_id", gameId).order("created_at", { ascending: true }),
    db.from("players").select("id,name").eq("game_id", gameId),
  ]);
  const game = gameRes.data as Game | null;
  if (!game) notFound();
  return (
    <BoardView
      game={game}
      winners={(winnersRes.data as WinnerRow[]) ?? []}
      players={(playersRes.data as Pick<Player, "id" | "name">[]) ?? []}
    />
  );
}
