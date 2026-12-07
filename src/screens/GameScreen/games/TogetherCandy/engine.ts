// Pure game logic for Together Candy co-op Match-3.
// Handles board generation, T/L shape detection (Wrapped), Striped candies,
// Color Bombs, and super Special-on-Special combos.

import {
  BIG,
  Bounds,
  COLORS,
  COLS,
  Frame,
  GameState,
  ROWS,
  SPLIT_COL,
  Slot,
  Task,
  colorOf,
  kindOf,
  stripeHOf,
  stripeVOf,
  wrappedOf,
} from './types';
import { LEVELS, TaskDef, config } from './levels';

export type Rng = () => number;

export function seededRng(seed: number): Rng {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FULL: Bounds = { c0: 0, c1: COLS - 1 };
const N = ROWS * COLS;

const randColor = (rng: Rng) => Math.floor(rng() * COLORS);

/** Columns a player may touch. One board = everything; split board = own half. */
export function boundsFor(split: number | null, slot: Slot): Bounds {
  if (split === null) return FULL;
  return slot === 0 ? { c0: 0, c1: split - 1 } : { c0: split, c1: COLS - 1 };
}

export function iceLeft(ice: number[]): number {
  let n = 0;
  for (const v of ice) if (v > 0) n++;
  return n;
}

/** Fresh board with no initial matches. */
export function makeBoard(rng: Rng): number[] {
  const cells = new Array<number>(N).fill(0);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const bad = new Set<number>();
      if (c >= 2 && cells[r * COLS + c - 1] === cells[r * COLS + c - 2]) {
        bad.add(cells[r * COLS + c - 1]);
      }
      if (r >= 2 && cells[(r - 1) * COLS + c] === cells[(r - 2) * COLS + c]) {
        bad.add(cells[(r - 1) * COLS + c]);
      }
      let v = randColor(rng);
      while (bad.has(v)) v = randColor(rng);
      cells[r * COLS + c] = v;
    }
  }
  return cells;
}

export interface MatchGroup {
  cells: number[];
  color: number;
  isTL: boolean;
  spawnType: number | null; // null = no special, or stripeH/V, wrapped, BIG
}

/**
 * Finds all straight runs (horizontal/vertical) and identifies T/L intersections.
 */
export function findMatchGroups(cells: number[], b: Bounds): MatchGroup[] {
  const hRuns: { cells: number[]; color: number }[] = [];
  for (let r = 0; r < ROWS; r++) {
    let start = b.c0;
    for (let c = b.c0; c <= b.c1 + 1; c++) {
      const col = c <= b.c1 ? colorOf(cells[r * COLS + c]) : -2;
      const same = col >= 0 && col === colorOf(cells[r * COLS + start]);
      if (!same) {
        if (c - start >= 3) {
          const run: number[] = [];
          for (let k = start; k < c; k++) run.push(r * COLS + k);
          hRuns.push({ cells: run, color: colorOf(cells[r * COLS + start]) });
        }
        start = c;
      }
    }
  }

  const vRuns: { cells: number[]; color: number }[] = [];
  for (let c = b.c0; c <= b.c1; c++) {
    let start = 0;
    for (let r = 0; r <= ROWS; r++) {
      const col = r < ROWS ? colorOf(cells[r * COLS + c]) : -2;
      const same = col >= 0 && col === colorOf(cells[start * COLS + c]);
      if (!same) {
        if (r - start >= 3) {
          const run: number[] = [];
          for (let k = start; k < r; k++) run.push(k * COLS + c);
          vRuns.push({ cells: run, color: colorOf(cells[start * COLS + c]) });
        }
        start = r;
      }
    }
  }

  const groups: MatchGroup[] = [];
  const usedH = new Set<number>();
  const usedV = new Set<number>();

  // Check for T/L intersections between an H run and V run
  for (let hi = 0; hi < hRuns.length; hi++) {
    if (usedH.has(hi)) continue;
    for (let vi = 0; vi < vRuns.length; vi++) {
      if (usedV.has(vi)) continue;
      if (hRuns[hi].color === vRuns[vi].color) {
        const intersection = hRuns[hi].cells.find((idx) => vRuns[vi].cells.includes(idx));
        if (intersection !== undefined) {
          const combined = Array.from(new Set([...hRuns[hi].cells, ...vRuns[vi].cells]));
          groups.push({
            cells: combined,
            color: hRuns[hi].color,
            isTL: true,
            spawnType: wrappedOf(hRuns[hi].color),
          });
          usedH.add(hi);
          usedV.add(vi);
          break;
        }
      }
    }
  }

  // Remaining H runs
  for (let hi = 0; hi < hRuns.length; hi++) {
    if (usedH.has(hi)) continue;
    const run = hRuns[hi];
    let spawn: number | null = null;
    if (run.cells.length >= 5) {
      spawn = BIG;
    } else if (run.cells.length === 4) {
      spawn = stripeVOf(run.color); // Horizontal match creates vertical stripe (or vice-versa)
    }
    groups.push({
      cells: run.cells,
      color: run.color,
      isTL: false,
      spawnType: spawn,
    });
  }

  // Remaining V runs
  for (let vi = 0; vi < vRuns.length; vi++) {
    if (usedV.has(vi)) continue;
    const run = vRuns[vi];
    let spawn: number | null = null;
    if (run.cells.length >= 5) {
      spawn = BIG;
    } else if (run.cells.length === 4) {
      spawn = stripeHOf(run.color);
    }
    groups.push({
      cells: run.cells,
      color: run.color,
      isTL: false,
      spawnType: spawn,
    });
  }

  return groups;
}

export function findRuns(cells: number[], b: Bounds): number[][] {
  const groups = findMatchGroups(cells, b);
  return groups.map((g) => g.cells);
}

/** Check if playable swap moves exist */
export function hasMoves(cells: number[], b: Bounds): boolean {
  const c = cells.slice();
  for (let r = 0; r < ROWS; r++) {
    for (let col = b.c0; col <= b.c1; col++) {
      const i = r * COLS + col;
      if (c[i] < 0) continue;
      const neighbours: number[] = [];
      if (col + 1 <= b.c1) neighbours.push(i + 1);
      if (r + 1 < ROWS) neighbours.push(i + COLS);
      for (const j of neighbours) {
        if (c[j] < 0) continue;
        if (kindOf(c[i]) > 0 || kindOf(c[j]) > 0) return true;
        const t = c[i];
        c[i] = c[j];
        c[j] = t;
        const found = findRuns(c, b).length > 0;
        c[j] = c[i];
        c[i] = t;
        if (found) return true;
      }
    }
  }
  return false;
}

/**
 * All legal swaps inside `b`, best first, as [fromIndex, toIndex] pairs.
 *
 * Mirrors applyMove(): a swap is legal if it makes a match, or if either candy is
 * special (special + anything always fires). Ranked so the hint points at the juiciest
 * move: special combos > bigger matches > everything else. Ties break by board order,
 * so both phones compute the SAME hint from the same state (no RNG, fully deterministic).
 */
export function findLegalMoves(cells: number[], b: Bounds): [number, number][] {
  const c = cells.slice();
  const scored: { pair: [number, number]; score: number; order: number }[] = [];
  let order = 0;

  for (let r = 0; r < ROWS; r++) {
    for (let col = b.c0; col <= b.c1; col++) {
      const i = r * COLS + col;
      if (c[i] < 0) continue;
      const neighbours: number[] = [];
      if (col + 1 <= b.c1) neighbours.push(i + 1);
      if (r + 1 < ROWS) neighbours.push(i + COLS);

      for (const j of neighbours) {
        if (c[j] < 0) continue;
        const ki = kindOf(c[i]);
        const kj = kindOf(c[j]);
        let score = 0;

        if (ki > 0 || kj > 0) {
          score = ki > 0 && kj > 0 ? 1000 : 500;
        } else {
          const t = c[i];
          c[i] = c[j];
          c[j] = t;
          const groups = findMatchGroups(c, b);
          c[j] = c[i];
          c[i] = t;
          if (groups.length === 0) continue;
          for (const g of groups) {
            score += g.cells.length * 10 + (g.spawnType !== null ? 100 : 0);
          }
        }
        scored.push({ pair: [i, j], score, order: order++ });
      }
    }
  }

  scored.sort((x, y) => y.score - x.score || x.order - y.order);
  return scored.map((s) => s.pair);
}

export function ensurePlayable(
  cells: number[],
  split: number | null,
  rng: Rng
): { cells: number[]; shuffled: boolean } {
  const ok = (c: number[]) =>
    split === null
      ? hasMoves(c, FULL)
      : hasMoves(c, boundsFor(split, 0)) && hasMoves(c, boundsFor(split, 1));
  if (ok(cells)) return { cells, shuffled: false };
  let c = makeBoard(rng);
  for (let t = 0; t < 200 && !ok(c); t++) c = makeBoard(rng);
  return { cells: c, shuffled: true };
}

/**
 * Drops candies down and refills from the top.
 * Returns a flat list of [toIndex, fromRow, toIndex, fromRow, ...] so the UI can
 * animate every candy falling from where it really was (fromRow < 0 = new candy
 * entering from above the board).
 */
function gravity(cells: number[], b: Bounds, rng: Rng): number[] {
  const falls: number[] = [];
  for (let c = b.c0; c <= b.c1; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const v = cells[r * COLS + c];
      if (v >= 0) {
        if (r !== write) {
          cells[write * COLS + c] = v;
          falls.push(write * COLS + c, r);
        }
        write--;
      }
    }
    const fresh = write + 1; // number of brand-new candies in this column
    for (let r = write; r >= 0; r--) {
      cells[r * COLS + c] = randColor(rng);
      falls.push(r * COLS + c, r - fresh);
    }
  }
  return falls;
}

function mostCommonColor(cells: number[], b: Bounds): number {
  const count = new Array<number>(COLORS).fill(0);
  for (let r = 0; r < ROWS; r++) {
    for (let c = b.c0; c <= b.c1; c++) {
      const col = colorOf(cells[r * COLS + c]);
      if (col >= 0) count[col]++;
    }
  }
  let best = 0;
  let bestN = -1;
  for (let i = 0; i < COLORS; i++) {
    if (count[i] > bestN) {
      best = i;
      bestN = count[i];
    }
  }
  return best;
}

export interface Stats {
  score: number;
  cleared: number;
  boomsMade: number;
  wrappedMade: number;
  bigMade: number;
  boomsUsed: number;
  wrappedUsed: number;
  bigUsed: number;
  combosTriggered: number;
  cascades: number;
  colorsCleared: Record<number, number>;
}

/**
 * Resolves matches, cascades, gravity, and specials until calm.
 */
export function resolve(
  cells0: number[],
  ice0: number[],
  b: Bounds,
  rng: Rng,
  extra0: Set<number>,
  override0: Map<number, number>,
  swapSpots0: number[]
) {
  const cur = cells0.slice();
  const ice = ice0.slice();
  const frames: Frame[] = [];
  const stats: Stats = {
    score: 0,
    cleared: 0,
    boomsMade: 0,
    wrappedMade: 0,
    bigMade: 0,
    boomsUsed: 0,
    wrappedUsed: 0,
    bigUsed: 0,
    combosTriggered: 0,
    cascades: 0,
    colorsCleared: {},
  };
  let mult = 1;
  let extra = extra0;
  let override = override0;
  let spots = swapSpots0;

  for (let it = 0; it < 80; it++) {
    const groups = findMatchGroups(cur, b);
    if (groups.length === 0 && extra.size === 0) break;

    if (it > 0) stats.cascades++;

    const removed = new Set<number>(extra);
    const spawns = new Map<number, number>();

    for (const group of groups) {
      for (const i of group.cells) removed.add(i);

      if (group.spawnType !== null) {
        let at = group.cells.find((i) => spots.includes(i));
        if (at === undefined) at = group.cells[Math.floor(group.cells.length / 2)];
        spawns.set(at, group.spawnType);

        const k = kindOf(group.spawnType);
        if (k === 1 || k === 2) stats.boomsMade++;
        else if (k === 3) stats.wrappedMade++;
        else if (k === 4) stats.bigMade++;
      }
    }

    // Trigger special candies: Striped, Wrapped, Color Bomb
    const queue = [...removed].filter((i) => kindOf(cur[i]) > 0);
    const done = new Set<number>();
    let stepBooms = 0;
    let stepWrapped = 0;
    let stepBig = 0;

    while (queue.length > 0) {
      const i = queue.pop() as number;
      if (done.has(i)) continue;
      done.add(i);
      const k = kindOf(cur[i]);
      const r0 = Math.floor(i / COLS);
      const c0 = i % COLS;

      if (k === 1) {
        // Striped Horizontal: blasts entire row
        stats.boomsUsed++;
        stepBooms++;
        for (let c = b.c0; c <= b.c1; c++) {
          const j = r0 * COLS + c;
          if (cur[j] >= 0 && !removed.has(j)) {
            removed.add(j);
            if (kindOf(cur[j]) > 0) queue.push(j);
          }
        }
      } else if (k === 2) {
        // Striped Vertical: blasts entire column
        stats.boomsUsed++;
        stepBooms++;
        for (let r = 0; r < ROWS; r++) {
          const j = r * COLS + c0;
          if (cur[j] >= 0 && !removed.has(j)) {
            removed.add(j);
            if (kindOf(cur[j]) > 0) queue.push(j);
          }
        }
      } else if (k === 3) {
        // Wrapped: blasts 3x3 surrounding cells
        stats.wrappedUsed++;
        stepWrapped++;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const r = r0 + dr;
            const c = c0 + dc;
            if (r < 0 || r >= ROWS || c < b.c0 || c > b.c1) continue;
            const j = r * COLS + c;
            if (cur[j] >= 0 && !removed.has(j)) {
              removed.add(j);
              if (kindOf(cur[j]) > 0) queue.push(j);
            }
          }
        }
      } else if (k === 4) {
        // Color Bomb: clears all of one color
        stats.bigUsed++;
        stepBig++;
        const col = override.has(i) ? (override.get(i) as number) : mostCommonColor(cur, b);
        if (col >= 0) {
          for (let r = 0; r < ROWS; r++) {
            for (let c = b.c0; c <= b.c1; c++) {
              const j = r * COLS + c;
              if (cur[j] >= 0 && colorOf(cur[j]) === col && !removed.has(j)) {
                removed.add(j);
                if (kindOf(cur[j]) > 0) queue.push(j);
              }
            }
          }
        }
      }
    }

    stats.cleared += removed.size;
    stats.score +=
      (removed.size * 10 + stepBooms * 30 + stepWrapped * 40 + stepBig * 100) * mult;
    mult++;

    // Track colors cleared for color_clear tasks
    for (const idx of removed) {
      const c = colorOf(cur[idx]);
      if (c >= 0) {
        stats.colorsCleared[c] = (stats.colorsCleared[c] || 0) + 1;
      }
    }

    frames.push({ cells: cur.slice(), ice: ice.slice(), clearing: [...removed] });

    for (const i of removed) {
      cur[i] = -1;
      if (ice[i] > 0) ice[i]--;
    }

    spawns.forEach((v, i) => {
      cur[i] = v;
    });

    const falls = gravity(cur, b, rng);
    frames.push({ cells: cur.slice(), ice: ice.slice(), clearing: [], falls });

    extra = new Set();
    override = new Map();
    spots = [];
  }

  return { cells: cur, ice, frames, stats };
}

// ---------------------------------------------------------------- Game Setup

export function newGame(level: number, rng: Rng, now: number): GameState {
  const lv = Math.min(Math.max(level, 1), LEVELS.length);
  // Draw ONE number from the caller's rng and build the whole starting board from it,
  // so the board can always be rebuilt from `seed` (and is also saved as `startCells`).
  const seed = Math.floor(rng() * 0x7fffffff);
  const boardRng = seededRng(seed);
  const { cells } = ensurePlayable(makeBoard(boardRng), null, boardRng);
  return {
    version: 1,
    level: lv,
    score: 0,
    seed,
    startCells: cells.slice(),
    cells,
    ice: new Array<number>(N).fill(0),
    status: 'playing',
    split: null,
    task: null,
    taskIdx: 0,
    lastTaskEndAt: now,
  };
}

export const levelDef = (state: GameState) => LEVELS[state.level - 1];

export function totalLevels(): number {
  return LEVELS.length;
}

// ---------------------------------------------------------------- Tasks

function shuffled<T>(arr: T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function pickIceCells(ice: number[], c0: number, c1: number, count: number, rng: Rng): number[] {
  const candidates: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = c0; c <= c1; c++) {
      if (ice[r * COLS + c] === 0) candidates.push(r * COLS + c);
    }
  }
  return shuffled(candidates, rng).slice(0, count);
}

export function shouldAutoStart(state: GameState, now: number): boolean {
  if (!config.tasksEnabled || state.status !== 'playing' || state.task) return false;
  const lv = levelDef(state);
  const next: TaskDef | undefined = lv.tasks[state.taskIdx];
  if (!next) return false;
  return state.score >= next.atScore || now - state.lastTaskEndAt >= lv.idleSec * 1000;
}

export function startTask(state: GameState, rng: Rng, now: number): GameState | null {
  if (!config.tasksEnabled || state.status !== 'playing' || state.task) return null;
  const def = levelDef(state).tasks[state.taskIdx];
  if (!def) return null;

  const split = def.split || (def.kind === 'ice' && def.assignee !== 2);
  const splitCol = split ? SPLIT_COL : null;

  let ice = state.ice.slice();
  let placed = 0;

  if (def.kind === 'ice') {
    const layers = def.iceLayers ?? 1;
    let picks: number[];
    if (def.assignee === 2 && split) {
      const left = Math.ceil(def.target / 2);
      picks = [
        ...pickIceCells(ice, 0, SPLIT_COL - 1, left, rng),
        ...pickIceCells(ice, SPLIT_COL, COLS - 1, def.target - left, rng),
      ];
    } else if (def.assignee === 2) {
      picks = pickIceCells(ice, 0, COLS - 1, def.target, rng);
    } else if (def.assignee === 0) {
      picks = pickIceCells(ice, 0, SPLIT_COL - 1, def.target, rng);
    } else {
      picks = pickIceCells(ice, SPLIT_COL, COLS - 1, def.target, rng);
    }
    for (const i of picks) ice[i] = layers;
    placed = picks.length;
  }

  const { cells } = ensurePlayable(state.cells, splitCol, rng);
  const task: Task = {
    kind: def.kind,
    title: def.title,
    target: def.kind === 'ice' ? placed : def.target,
    progress: 0,
    made: 0,
    assignee: def.assignee,
    split: split,
    endsAt: def.limitSec ? now + def.limitSec * 1000 : null,
    iceTotal: placed,
    p1Done: false,
    p2Done: false,
    ...(def.targetColor !== undefined ? { targetColor: def.targetColor } : {}),
    ...(def.kind === 'color_clear' ? { colorCounts: {} } : {}),
  };

  return { ...state, version: state.version + 1, cells, ice, split: splitCol, task };
}

function taskDone(task: Task, ice: number[]): boolean {
  if (task.kind === 'ice') return iceLeft(ice) === 0;
  if (task.kind === 'both_specials') return Boolean(task.p1Done && task.p2Done);
  return task.progress >= task.target;
}

function checkWin(state: GameState): GameState {
  if (state.status !== 'playing' || state.task) return state;
  const lv = levelDef(state);
  const tasksDone = !config.tasksEnabled || state.taskIdx >= lv.tasks.length;
  if (tasksDone && state.score >= lv.target) return { ...state, status: 'won' };
  return state;
}

function mergeTask(state: GameState, rng: Rng, now: number): { state: GameState; frames: Frame[] } {
  const settled = resolve(state.cells, state.ice, FULL, rng, new Set(), new Map(), []);
  let next: GameState = {
    ...state,
    version: state.version + 1,
    cells: settled.cells,
    ice: settled.ice,
    score: state.score + settled.stats.score,
    split: null,
    task: null,
    taskIdx: state.taskIdx + 1,
    lastTaskEndAt: now,
  };
  const frames = settled.frames;
  const p = ensurePlayable(next.cells, null, rng);
  if (p.shuffled) {
    next = { ...next, cells: p.cells };
    frames.push({ cells: p.cells.slice(), ice: next.ice.slice(), clearing: [] });
  }
  return { state: checkWin(next), frames };
}

export function expireIfDue(
  state: GameState,
  rng: Rng,
  now: number
): { state: GameState; frames: Frame[] } | null {
  if (!state.task || state.task.endsAt === null || now <= state.task.endsAt) return null;
  return mergeTask(state, rng, now);
}

// ---------------------------------------------------------------- Moves & Combos

export type MoveFail = 'over' | 'invalid' | 'locked' | 'nomatch';
export type MoveResult =
  | { ok: false; reason: MoveFail }
  | {
      ok: true;
      state: GameState;
      frames: Frame[];
      refilled: boolean;
      taskDone: boolean;
      won: boolean;
    };

/**
 * Executes a move, checking adjacent validity, boundary constraints, and special combos.
 */
export function applyMove(
  state: GameState,
  slot: Slot,
  a: number,
  b: number,
  rng: Rng,
  now: number
): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'over' };
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= N || b >= N) {
    return { ok: false, reason: 'invalid' };
  }

  const ra = Math.floor(a / COLS);
  const ca = a % COLS;
  const rb = Math.floor(b / COLS);
  const cb = b % COLS;
  if (Math.abs(ra - rb) + Math.abs(ca - cb) !== 1) return { ok: false, reason: 'invalid' };

  const bounds = boundsFor(state.split, slot);
  if (ca < bounds.c0 || ca > bounds.c1 || cb < bounds.c0 || cb > bounds.c1) {
    return { ok: false, reason: 'locked' };
  }

  const cur = state.cells.slice();
  const va = cur[a];
  const vb = cur[b];
  if (va < 0 || vb < 0) return { ok: false, reason: 'invalid' };

  cur[a] = vb;
  cur[b] = va;
  const ka = kindOf(va);
  const kb = kindOf(vb);

  const extra = new Set<number>();
  const override = new Map<number, number>();
  let isSuperCombo = false;

  // SPECIAL CANDY COMBINATIONS (Direct Swaps):
  if (ka > 0 && kb > 0) {
    isSuperCombo = true;

    // 1. Color Bomb + Color Bomb: Screen Wipe!
    if (ka === 4 && kb === 4) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = bounds.c0; c <= bounds.c1; c++) {
          extra.add(r * COLS + c);
        }
      }
    }
    // 2. Color Bomb + Striped / Wrapped: Turns all target candies into stripes/wraps!
    else if (ka === 4 || kb === 4) {
      const bombPos = ka === 4 ? b : a;
      const otherVal = ka === 4 ? vb : va;
      const targetColor = colorOf(otherVal);
      const otherKind = kindOf(otherVal);

      extra.add(bombPos);
      override.set(bombPos, -1);

      // Convert matching colored candies into special candies
      for (let r = 0; r < ROWS; r++) {
        for (let c = bounds.c0; c <= bounds.c1; c++) {
          const idx = r * COLS + c;
          if (cur[idx] >= 0 && colorOf(cur[idx]) === targetColor) {
            cur[idx] = otherKind === 3 ? wrappedOf(targetColor) : stripeHOf(targetColor);
            extra.add(idx);
          }
        }
      }
    }
    // 3. Striped + Wrapped: Giant 3-row x 3-column cross blast!
    else if ((ka === 1 || ka === 2) && kb === 3) {
      const centerR = rb;
      const centerC = cb;
      for (let dr = -1; dr <= 1; dr++) {
        const r = centerR + dr;
        if (r >= 0 && r < ROWS) {
          for (let c = bounds.c0; c <= bounds.c1; c++) extra.add(r * COLS + c);
        }
      }
      for (let dc = -1; dc <= 1; dc++) {
        const c = centerC + dc;
        if (c >= bounds.c0 && c <= bounds.c1) {
          for (let r = 0; r < ROWS; r++) extra.add(r * COLS + c);
        }
      }
    } else if (ka === 3 && (kb === 1 || kb === 2)) {
      const centerR = ra;
      const centerC = ca;
      for (let dr = -1; dr <= 1; dr++) {
        const r = centerR + dr;
        if (r >= 0 && r < ROWS) {
          for (let c = bounds.c0; c <= bounds.c1; c++) extra.add(r * COLS + c);
        }
      }
      for (let dc = -1; dc <= 1; dc++) {
        const c = centerC + dc;
        if (c >= bounds.c0 && c <= bounds.c1) {
          for (let r = 0; r < ROWS; r++) extra.add(r * COLS + c);
        }
      }
    }
    // 4. Striped + Striped: 1 Row + 1 Column cross blast
    else if ((ka === 1 || ka === 2) && (kb === 1 || kb === 2)) {
      for (let c = bounds.c0; c <= bounds.c1; c++) extra.add(ra * COLS + c);
      for (let r = 0; r < ROWS; r++) extra.add(r * COLS + ca);
    }
    // 5. Wrapped + Wrapped: 5x5 explosion
    else if (ka === 3 && kb === 3) {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const r = ra + dr;
          const c = ca + dc;
          if (r >= 0 && r < ROWS && c >= bounds.c0 && c <= bounds.c1) {
            extra.add(r * COLS + c);
          }
        }
      }
    }
  } else if (ka === 4 || kb === 4) {
    // Color Bomb swapped with standard candy
    const bigPos = ka === 4 ? b : a;
    const other = ka === 4 ? vb : va;
    extra.add(bigPos);
    override.set(bigPos, colorOf(other));
  } else {
    if (ka > 0) extra.add(b);
    if (kb > 0) extra.add(a);
  }

  if (extra.size === 0 && findRuns(cur, bounds).length === 0) {
    return { ok: false, reason: 'nomatch' };
  }

  const first = resolve(cur, state.ice, bounds, rng, extra, override, [a, b]);
  const frames: Frame[] = [{ cells: cur.slice(), ice: state.ice.slice(), clearing: [] }, ...first.frames];
  const s = first.stats;
  if (isSuperCombo) s.combosTriggered++;

  let task = state.task ? { ...state.task } : null;
  if (task) {
    const counts = task.assignee === 2 || task.assignee === slot;
    if (task.kind === 'ice') {
      task.progress = task.iceTotal - iceLeft(first.ice);
    } else if (counts && task.kind === 'booms') {
      task.progress += s.boomsMade;
    } else if (counts && task.kind === 'specials') {
      task.progress += s.boomsMade + s.wrappedMade + s.bigMade;
    } else if (counts && task.kind === 'activations') {
      task.progress += s.boomsUsed + s.wrappedUsed + s.bigUsed;
    } else if (counts && task.kind === 'wrapped') {
      task.progress += s.wrappedMade;
    } else if (counts && task.kind === 'bigbooms') {
      // "Create N Color Bombs": count bombs MADE (this used to count bombs used)
      task.made += s.bigMade;
      task.progress += s.bigMade;
    } else if (counts && task.kind === 'combos') {
      task.progress += s.combosTriggered;
    } else if (counts && task.kind === 'cascades') {
      if (s.cascades >= task.target) {
        task.progress = task.target;
      } else {
        task.progress = Math.max(task.progress, s.cascades);
      }
    } else if (counts && task.kind === 'color_clear') {
      // Running total per color. With a targetColor only that color counts; otherwise the
      // mission is "clear N of ONE color", so progress is the best single color so far.
      const counts: Record<number, number> = { ...(task.colorCounts ?? {}) };
      for (const colKey of Object.keys(s.colorsCleared)) {
        const col = Number(colKey);
        counts[col] = (counts[col] || 0) + s.colorsCleared[col];
      }
      task.colorCounts = counts;
      if (task.targetColor !== undefined) {
        task.progress = counts[task.targetColor] || 0;
      } else {
        let best = 0;
        for (const col of Object.keys(counts)) best = Math.max(best, counts[Number(col)]);
        task.progress = best;
      }
    } else if (counts && task.kind === 'both_specials') {
      if (slot === 0 && (s.boomsMade > 0 || s.wrappedMade > 0 || s.bigMade > 0)) {
        task.p1Done = true;
      }
      if (slot === 1 && (s.boomsMade > 0 || s.wrappedMade > 0 || s.bigMade > 0)) {
        task.p2Done = true;
      }
      task.progress = (task.p1Done ? 1 : 0) + (task.p2Done ? 1 : 0);
    } else if (counts && task.kind === 'score') {
      task.progress += s.score;
    }
  }

  let next: GameState = {
    ...state,
    version: state.version + 1,
    cells: first.cells,
    ice: first.ice,
    score: state.score + s.score,
    task,
  };

  let finished = false;
  if (task && taskDone(task, next.ice)) {
    finished = true;
    const merged = mergeTask(next, rng, now);
    next = merged.state;
    frames.push(...merged.frames);
  }

  let refilled = false;
  const p = ensurePlayable(next.cells, next.split, rng);
  if (p.shuffled) {
    refilled = true;
    next = { ...next, cells: p.cells };
    frames.push({ cells: p.cells.slice(), ice: next.ice.slice(), clearing: [] });
  }

  next = checkWin(next);
  return { ok: true, state: next, frames, refilled, taskDone: finished, won: next.status === 'won' };
}

// ---------------------------------------------------------------- Replay

export interface LoggedMove {
  slot: Slot;
  a: number;
  b: number;
  /** clock value passed to applyMove (task timers / merge timestamps) */
  now: number;
}

/**
 * Re-plays a list of moves from `initial` exactly the way the live game does
 * (rng = seededRng(state.version) for every move). Illegal moves are skipped, like a
 * rejected swap. Used by tests: two devices given the same start + moves must agree.
 */
export function replayMoves(initial: GameState, moves: LoggedMove[]): GameState {
  let state = initial;
  for (const m of moves) {
    const res = applyMove(state, m.slot, m.a, m.b, seededRng(state.version), m.now);
    if (res.ok) state = res.state;
  }
  return state;
}
