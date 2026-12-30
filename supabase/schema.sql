-- Bingo 75 bolas - esquema Supabase
create extension if not exists pgcrypto;

create table public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'lobby' check (status in ('lobby','playing','finished')),
  drawn_numbers int[] not null default '{}',
  current_number int,
  prize_line boolean not null default false,
  prize_corners boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  token text not null default encode(gen_random_bytes(12),'hex'),
  created_at timestamptz not null default now(),
  unique (game_id, token)
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  card_index int not null,
  numbers jsonb not null, -- 5x5, centro null (FREE)
  created_at timestamptz not null default now(),
  unique (game_id, player_id, card_index)
);

create table public.winners (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  prize_type text not null check (prize_type in ('linea','esquinas','completo')),
  detail jsonb,
  created_at timestamptz not null default now(),
  unique (game_id, card_id, prize_type)
);

create index on public.players (game_id);
create index on public.cards (game_id);
create index on public.cards (player_id);
create index on public.winners (game_id);

-- Realtime
alter publication supabase_realtime add table public.games;
alter publication supabase_realtime add table public.winners;

-- RLS: lectura pública (anon), escrituras solo con service_role
alter table public.games enable row level security;
alter table public.players enable row level security;
alter table public.cards enable row level security;
alter table public.winners enable row level security;

create policy "read games"   on public.games   for select using (true);
create policy "read players" on public.players for select using (true);
create policy "read cards"   on public.cards   for select using (true);
create policy "read winners" on public.winners for select using (true);
