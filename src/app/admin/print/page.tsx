import Link from "next/link";
import { notFound } from "next/navigation";
import { BingoCard } from "@/components/BingoCard";
import { getAdminDb, isAdminAuthed } from "@/lib/adminAuth";
import type { CardRow, Game, Player } from "@/lib/types";
import { PrintButton } from "./PrintButton";

export const instant = false;

export default async function PrintPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string }>;
}) {
  if (!(await isAdminAuthed())) notFound();
  const { game: gameId } = await searchParams;
  if (!gameId) notFound();

  const db = getAdminDb();
  const [gameRes, playersRes, cardsRes] = await Promise.all([
    db.from("games").select("*").eq("id", gameId).single(),
    db
      .from("players")
      .select("*")
      .eq("game_id", gameId)
      .order("created_at", { ascending: true }),
    db
      .from("cards")
      .select("*")
      .eq("game_id", gameId)
      .order("card_index", { ascending: true }),
  ]);

  const game = gameRes.data as Game | null;
  if (!game) notFound();
  const players = (playersRes.data as Player[]) ?? [];
  const cards = (cardsRes.data as CardRow[]) ?? [];

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="no-print w-full h-1.5 bg-dark-tertiary" />
      <header className="no-print max-w-5xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md">
          <Link href="/admin" className="inline-flex items-center gap-gutter-xs text-sm font-semibold text-black/70 hover:text-black">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Volver</span>
          </Link>
          <span className="font-headline text-headline-md">{game.name} · Cartones</span>
        </div>
        <PrintButton />
      </header>

      <main className="max-w-5xl mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {players.map((p) => {
          const own = cards.filter((c) => c.player_id === p.id);
          if (own.length === 0) return null;
          return (
            <section key={p.id} className="print-card flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md">{p.name}</h2>
              <div className="flex flex-wrap gap-gutter-md">
                {own.map((c) => (
                  <div key={c.id} className="print-card flex flex-col items-center gap-gutter-xs">
                    <span className="font-label text-label-sm">Cartón #{c.card_index}</span>
                    <BingoCard numbers={c.numbers} drawn={new Set()} size="md" />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
