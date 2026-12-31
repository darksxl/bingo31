-- Bingo 75 bolas - esquema Supabase
-- Re-ejecutable: aplica/actualiza tablas, RLS y RPC sin borrar datos existentes.
create extension if not exists pgcrypto;

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'lobby' check (status in ('lobby','playing','finished')),
  drawn_numbers int[] not null default '{}',
  current_number int,
  prize_line boolean not null default false,
  prize_corners boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  token text not null default encode(gen_random_bytes(12),'hex'),
  created_at timestamptz not null default now(),
  unique (game_id, token)
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  card_index int not null,
  numbers jsonb not null, -- 5x5, centro null (FREE)
  created_at timestamptz not null default now(),
  unique (game_id, player_id, card_index)
);

create table if not exists public.winners (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  prize_type text not null check (prize_type in ('linea','esquinas','completo')),
  detail jsonb,
  created_at timestamptz not null default now(),
  unique (game_id, card_id, prize_type)
);

create index if not exists players_game_id_idx on public.players (game_id);
create index if not exists cards_game_id_idx on public.cards (game_id);
create index if not exists cards_player_id_idx on public.cards (player_id);
create index if not exists winners_game_id_idx on public.winners (game_id);

-- Realtime (solo tablas públicas de seguimiento)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'games') then
    alter publication supabase_realtime add table public.games;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'winners') then
    alter publication supabase_realtime add table public.winners;
  end if;
end $$;

-- RLS: lectura pública solo de games y winners; jugadores y cartones solo vía RPC
alter table public.games enable row level security;
alter table public.players enable row level security;
alter table public.cards enable row level security;
alter table public.winners enable row level security;

drop policy if exists "read games"   on public.games;
drop policy if exists "read players" on public.players;
drop policy if exists "read cards"   on public.cards;
drop policy if exists "read winners" on public.winners;

create policy "read games"   on public.games   for select using (true);
create policy "read winners" on public.winners for select using (true);

-- RPC: devuelve la partida, el jugador y sus cartones únicamente si el token coincide.
-- security definer permite leer players/cards sin exponer esas tablas al rol anon.
create or replace function public.get_player_cards(p_game_id uuid, p_token text)
returns table (
  id uuid,
  name text,
  status text,
  drawn_numbers int[],
  current_number int,
  prize_line boolean,
  prize_corners boolean,
  created_at timestamptz,
  player_id uuid,
  player_name text,
  cards jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select
    g.id,
    g.name,
    g.status,
    g.drawn_numbers,
    g.current_number,
    g.prize_line,
    g.prize_corners,
    g.created_at,
    p.id,
    p.name,
    coalesce(
      (select jsonb_agg(
         jsonb_build_object(
           'id', c.id,
           'game_id', c.game_id,
           'player_id', c.player_id,
           'card_index', c.card_index,
           'numbers', c.numbers,
           'created_at', c.created_at
         ) order by c.card_index
       )
       from public.cards c
       where c.game_id = g.id and c.player_id = p.id),
      '[]'::jsonb
    )
  from public.games g
  join public.players p on p.game_id = g.id
  where g.id = p_game_id and p.token = p_token;
end;
$$;

revoke all on function public.get_player_cards(uuid, text) from public;
grant execute on function public.get_player_cards(uuid, text) to anon, authenticated, service_role;
