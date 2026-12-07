// Core types and constants for Together Candy

export const ROWS = 8;
export const COLS = 8;
export const COLORS = 6;
export const SPLIT_COL = 4;

export type Slot = 0 | 1; // 0 = Player 1 (Host), 1 = Player 2 (Partner)

/**
 * Candy Value Encoding:
 * - Simple Candy: 0 to 5 (colors 0-5)
 * - Striped Horizontal: 10 to 15 (10 + color)
 * - Striped Vertical: 20 to 25 (20 + color)
 * - Wrapped Candy (L/T Shape): 30 to 35 (30 + color)
 * - Color Bomb: 50 (BIG)
 * - Empty: -1
 */
export const BIG = 50;
export const COLOR_BOMB = BIG;

export function colorOf(v: number): number {
  if (v < 0) return -1;
  if (v === BIG) return -1; // Color bomb has no intrinsic single color
  if (v >= 30 && v < 36) return v - 30; // Wrapped
  if (v >= 20 && v < 26) return v - 20; // Vertical Stripe
  if (v >= 10 && v < 16) return v - 10; // Horizontal Stripe
  if (v >= 0 && v < 6) return v; // Simple
  return -1;
}

/**
 * Kind of candy:
 * 0 = Normal
 * 1 = Striped Horizontal
 * 2 = Striped Vertical
 * 3 = Wrapped (L/T Shape)
 * 4 = Color Bomb
 */
export function kindOf(v: number): number {
  if (v < 0) return -1;
  if (v === BIG) return 4;
  if (v >= 30 && v < 36) return 3;
  if (v >= 20 && v < 26) return 2;
  if (v >= 10 && v < 16) return 1;
  if (v >= 0 && v < 6) return 0;
  return -1;
}

export function stripeHOf(color: number): number {
  return 10 + color;
}
export const stripedHOf = stripeHOf;

export function stripeVOf(color: number): number {
  return 20 + color;
}
export const stripedVOf = stripeVOf;

export function wrappedOf(color: number): number {
  return 30 + color;
}

export function boomOf(color: number): number {
  return stripeHOf(color);
}

export interface Bounds {
  c0: number;
  c1: number;
}

export type TaskKind =
  | 'ice'
  | 'booms'
  | 'bigbooms'
  | 'wrapped'
  | 'combos'
  | 'color_clear'
  | 'cascades'
  | 'both_specials'
  | 'score'
  | 'specials'
  | 'activations';

export interface Task {
  kind: TaskKind;
  title: string;
  target: number;
  progress: number;
  made: number;
  assignee: 0 | 1 | 2; // 0 = Player 1, 1 = Player 2, 2 = Together
  split: boolean;
  endsAt: number | null;
  iceTotal: number;
  targetColor?: number;
  /** color_clear: candies cleared so far, per color (progress = best color, or targetColor's count) */
  colorCounts?: Record<number, number>;
  p1Done?: boolean;
  p2Done?: boolean;
}

export interface Frame {
  cells: number[];
  ice: number[];
  clearing: number[];
  exploding?: number[];
  /** flat [toIndex, fromRow, ...]: which candies fell from which row (negative = new) */
  falls?: number[];
}

export interface GameState {
  version: number;
  level: number;
  score: number;
  cells: number[];
  ice: number[];
  status: 'playing' | 'won' | 'lost';
  split: number | null;
  task: Task | null;
  taskIdx: number;
  lastTaskEndAt: number;
  p1Score?: number;
  p2Score?: number;
  /** Seed the starting board was generated from (replay / debugging). */
  seed?: number;
  /** The board as it was at the start of the level, before any move. */
  startCells?: number[];
}
