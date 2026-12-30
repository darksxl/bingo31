"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase";
import type { Game } from "@/lib/types";

export function useGameRealtime(gameId: string, initial: Game) {
  const [override, setOverride] = useState<{ source: Game; value: Game } | null>(null);
  const game = override?.source === initial ? override.value : initial;

  useEffect(() => {
    let cancelled = false;
    let supabase: ReturnType<typeof getSupabaseBrowser>;
    try {
      supabase = getSupabaseBrowser();
    } catch {
      return;
    }
    const channel = supabase
      .channel(`game-${gameId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${gameId}` },
        (payload) => {
          if (!cancelled) setOverride({ source: initial, value: payload.new as Game });
        },
      )
      .subscribe();

    const onFocus = async () => {
      const { data } = await supabase.from("games").select("*").eq("id", gameId).single();
      if (data && !cancelled) setOverride({ source: initial, value: data as Game });
    };
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [gameId, initial]);

  return game;
}
