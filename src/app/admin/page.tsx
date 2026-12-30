import { cookies, headers } from "next/headers";
import { isAdminAuthed } from "@/lib/adminAuth";
import { getAdminGameData, listGamesAction } from "./actions";
import { AdminClient } from "./AdminClient";

export const instant = false;

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ game?: string }>;
}) {
  const authed = await isAdminAuthed();
  const sp = await searchParams;
  const selectedId = sp.game ?? null;

  let games: Awaited<ReturnType<typeof listGamesAction>> = [];
  let selected: Awaited<ReturnType<typeof getAdminGameData>> | null = null;

  if (authed) {
    games = await listGamesAction();
    const target = selectedId ?? games[0]?.id ?? null;
    if (target) {
      selected = await getAdminGameData(target);
      if (!selected.game) selected = null;
    }
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const origin = `${proto}://${host}`;

  await cookies();

  return <AdminClient authed={authed} games={games} selected={selected} origin={origin} />;
}
