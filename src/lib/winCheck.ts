import type { CardNumbers } from "./bingo75";

export type PrizeType = "linea" | "esquinas" | "completo";

export type LineKind = "row" | "col" | "diag";
export interface LineDetail {
  kind: LineKind;
  index: number; // row/col: 0-4, diag: 0=principal, 1=secundaria
}

export interface PrizeStatus {
  complete: boolean;
  completeMissing: number;
  corners: boolean;
  cornersMissing: number;
  bestLineMissing: number; // 0 = tiene línea
  bestLine: LineDetail | null;
  completedLines: LineDetail[];
}

function isMarked(value: number | null, drawn: Set<number>): boolean {
  return value === null || drawn.has(value);
}

const LINES: LineDetail[] = [
  { kind: "row", index: 0 },
  { kind: "row", index: 1 },
  { kind: "row", index: 2 },
  { kind: "row", index: 3 },
  { kind: "row", index: 4 },
  { kind: "col", index: 0 },
  { kind: "col", index: 1 },
  { kind: "col", index: 2 },
  { kind: "col", index: 3 },
  { kind: "col", index: 4 },
  { kind: "diag", index: 0 },
  { kind: "diag", index: 1 },
];

function lineCells(line: LineDetail): [number, number][] {
  if (line.kind === "row") return [0, 1, 2, 3, 4].map((c) => [line.index, c]);
  if (line.kind === "col") return [0, 1, 2, 3, 4].map((r) => [r, line.index]);
  if (line.index === 0) return [0, 1, 2, 3, 4].map((i) => [i, i]);
  return [0, 1, 2, 3, 4].map((i) => [i, 4 - i]);
}

function missingForCells(grid: CardNumbers, drawn: Set<number>, cells: [number, number][]): number {
  let missing = 0;
  for (const [r, c] of cells) {
    if (!isMarked(grid[r][c], drawn)) missing++;
  }
  return missing;
}

export function getPrizeStatus(grid: CardNumbers, drawnNumbers: number[]): PrizeStatus {
  const drawn = new Set(drawnNumbers);

  // completo (24 números)
  let completeMissing = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const v = grid[r][c];
      if (v !== null && !drawn.has(v)) completeMissing++;
    }
  }

  // esquinas
  const corners: [number, number][] = [
    [0, 0],
    [0, 4],
    [4, 0],
    [4, 4],
  ];
  const cornersMissing = missingForCells(grid, drawn, corners);

  // líneas
  let bestLineMissing = 5;
  let bestLine: LineDetail | null = null;
  const completedLines: LineDetail[] = [];
  for (const line of LINES) {
    const miss = missingForCells(grid, drawn, lineCells(line));
    if (miss === 0) completedLines.push(line);
    if (miss < bestLineMissing) {
      bestLineMissing = miss;
      bestLine = line;
    }
  }

  return {
    complete: completeMissing === 0,
    completeMissing,
    corners: cornersMissing === 0,
    cornersMissing,
    bestLineMissing,
    bestLine,
    completedLines,
  };
}

export function hasPrize(
  grid: CardNumbers,
  drawnNumbers: number[],
  prize: PrizeType,
): { won: boolean; detail: LineDetail | null } {
  const status = getPrizeStatus(grid, drawnNumbers);
  if (prize === "completo") return { won: status.complete, detail: null };
  if (prize === "esquinas") return { won: status.corners, detail: null };
  // linea: cualquier línea completa; devolvemos la primera
  const line = status.completedLines[0] ?? null;
  return { won: line !== null, detail: line };
}
