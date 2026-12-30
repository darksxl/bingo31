export type Cell = number | null;
export type CardNumbers = Cell[][]; // 5 rows x 5 cols, columns B I N G O

export const COLUMNS = ["B", "I", "N", "G", "O"] as const;
export type ColumnLetter = (typeof COLUMNS)[number];

export const RANGES: [number, number][] = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
];

export function columnLetter(n: number): ColumnLetter {
  if (n <= 15) return "B";
  if (n <= 30) return "I";
  if (n <= 45) return "N";
  if (n <= 60) return "G";
  return "O";
}

export function formatBall(n: number): string {
  return `${columnLetter(n)}-${n}`;
}

function shuffle<T>(a: T[]): T[] {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sample<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

function range(a: number, b: number): number[] {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

export function generateCard(): CardNumbers {
  const cols: number[][] = RANGES.map(([lo, hi], idx) => {
    const count = idx === 2 ? 4 : 5;
    return sample(range(lo, hi), count).sort((a, b) => a - b);
  });

  const grid: CardNumbers = Array.from({ length: 5 }, () =>
    Array<Cell>(5).fill(null),
  );

  for (let col = 0; col < 5; col++) {
    let numIdx = 0;
    for (let row = 0; row < 5; row++) {
      if (col === 2 && row === 2) {
        grid[row][col] = null;
      } else {
        grid[row][col] = cols[col][numIdx++];
      }
    }
  }
  return grid;
}

export function isValidCard(grid: CardNumbers): boolean {
  if (grid.length !== 5 || grid.some((r) => r.length !== 5)) return false;
  if (grid[2][2] !== null) return false;
  const seen = new Set<number>();
  for (let c = 0; c < 5; c++) {
    const [lo, hi] = RANGES[c];
    const vals: number[] = [];
    for (let r = 0; r < 5; r++) {
      const v = grid[r][c];
      if (c === 2 && r === 2) {
        if (v !== null) return false;
        continue;
      }
      if (typeof v !== "number") return false;
      if (v < lo || v > hi) return false;
      if (seen.has(v)) return false;
      seen.add(v);
      vals.push(v);
    }
    const expected = c === 2 ? 4 : 5;
    if (vals.length !== expected) return false;
    for (let i = 1; i < vals.length; i++) if (vals[i] <= vals[i - 1]) return false;
  }
  return seen.size === 24;
}

export function cardFingerprint(grid: CardNumbers): string {
  return JSON.stringify(grid);
}

export function generateCards(n: number): CardNumbers[] {
  const out: CardNumbers[] = [];
  const fingerprints = new Set<string>();
  let attempts = 0;
  while (out.length < n) {
    if (attempts++ > n * 2000) throw new Error("No se pudieron generar cartones únicos");
    const card = generateCard();
    if (!isValidCard(card)) continue;
    const fp = cardFingerprint(card);
    if (fingerprints.has(fp)) continue;
    fingerprints.add(fp);
    out.push(card);
  }
  return out;
}

export function allNumbers(): number[] {
  return range(1, 75);
}
