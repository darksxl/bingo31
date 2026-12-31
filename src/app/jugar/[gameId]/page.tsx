import { notFound } from "next/navigation";
import { getSupabaseAnon } from "@/lib/supabase";
import type { CardRow, Game, Player } from "@/lib/types";
import { PlayerView } from "./PlayerView";

export const instant = false;

type PlayerCardsRpcRow = {
  id: string;
  name: string;
  status: Game["status"];
  drawn_numbers: number[];
  current_number: number | null;
  prize_line: boolean;
  prize_corners: boolean;
  created_at: string;
  player_id: string;
  player_name: string;
  cards: CardRow[];
};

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

  const db = getSupabaseAnon();
  const { data, error } = await db.rpc("get_player_cards", {
    p_game_id: gameId,
    p_token: token,
  });
  if (error || !data || data.length === 0) notFound();

  const row = (data as PlayerCardsRpcRow[])[0];
  const game: Game = {
    id: row.id,
    name: row.name,
    status: row.status,
    drawn_numbers: row.drawn_numbers ?? [],
    current_number: row.current_number,
    prize_line: row.prize_line,
    prize_corners: row.prize_corners,
    created_at: row.created_at,
  };
  const player: Player = {
    id: row.player_id,
    game_id: row.id,
    name: row.player_name,
    token,
    created_at: row.created_at,
  };

  return <PlayerView game={game} player={player} cards={row.cards ?? []} />;
}
