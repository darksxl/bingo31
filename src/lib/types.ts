export type GameStatus = "lobby" | "playing" | "finished";
export type PrizeType = "linea" | "esquinas" | "completo";

export interface Game {
  id: string;
  name: string;
  status: GameStatus;
  drawn_numbers: number[];
  current_number: number | null;
  prize_line: boolean;
  prize_corners: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  game_id: string;
  name: string;
  token: string;
  created_at: string;
}

export interface CardRow {
  id: string;
  game_id: string;
  player_id: string;
  card_index: number;
  numbers: (number | null)[][]; // 5x5
  created_at: string;
}

export interface WinnerRow {
  id: string;
  game_id: string;
  card_id: string;
  player_id: string;
  prize_type: PrizeType;
  detail: unknown;
  created_at: string;
}
