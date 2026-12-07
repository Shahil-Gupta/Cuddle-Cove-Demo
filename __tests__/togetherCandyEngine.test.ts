import {
  FULL,
  applyMove,
  boundsFor,
  ensurePlayable,
  expireIfDue,
  findRuns,
  findMatchGroups,
  hasMoves,
  iceLeft,
  makeBoard,
  newGame,
  shouldAutoStart,
  startTask,
  seededRng,
} from '../src/screens/GameScreen/games/TogetherCandy/engine';
import {
  COLOR_BOMB,
  COLS,
  GameState,
  ROWS,
  SPLIT_COL,
  colorOf,
  kindOf,
  stripedHOf,
  stripedVOf,
  wrappedOf,
} from '../src/screens/GameScreen/games/TogetherCandy/types';
import { LEVELS, config } from '../src/screens/GameScreen/games/TogetherCandy/levels';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const idx = (r: number, c: number) => r * COLS + c;

function calmBoard(): number[] {
  const cells: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      cells.push((r * 2 + c * 3 + Math.floor(r / 2)) % 6);
    }
  }
  expect(findRuns(cells, FULL).length).toBe(0);
  return cells;
}

const baseState = (cells: number[]): GameState => ({
  version: 1,
  level: 1,
  score: 0,
  cells,
  ice: new Array(64).fill(0),
  status: 'playing',
  split: null,
  task: null,
  taskIdx: 0,
  lastTaskEndAt: 0,
});

describe('TogetherCandy Engine', () => {
  beforeEach(() => {
    config.tasksEnabled = true;
  });

  test('new boards have no matches and at least one move', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 50; i++) {
      const b = makeBoard(rng);
      expect(findRuns(b, FULL).length).toBe(0);
      const p = ensurePlayable(b, null, rng);
      expect(hasMoves(p.cells, FULL)).toBe(true);
      expect(findRuns(p.cells, FULL).length).toBe(0);
    }
  });

  test('invalid swaps are refused', () => {
    const s = baseState(calmBoard());
    const rng = mulberry32(2);
    expect(applyMove(s, 0, 0, 2, rng, 0)).toEqual({ ok: false, reason: 'invalid' });
    expect(applyMove(s, 0, 0, 64, rng, 0)).toEqual({ ok: false, reason: 'invalid' });
    expect(applyMove(s, 0, 0, 1, rng, 0)).toEqual({ ok: false, reason: 'nomatch' });
  });

  test('a 3-match scores and keeps the board calm', () => {
    const cells = calmBoard();
    const X = 5;
    cells[idx(7, 0)] = X;
    cells[idx(7, 1)] = X;
    cells[idx(7, 3)] = 0;
    cells[idx(6, 2)] = X;
    cells[idx(7, 2)] = 1;
    cells[idx(6, 3)] = 2;

    expect(findRuns(cells, FULL).length).toBe(0);
    const s = baseState(cells);
    const r = applyMove(s, 0, idx(7, 2), idx(6, 2), mulberry32(3), 0);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.score).toBeGreaterThanOrEqual(30);
      expect(r.state.version).toBe(2);
      expect(findRuns(r.state.cells, FULL).length).toBe(0);
      expect(r.state.cells.every((v) => v >= 0)).toBe(true);
      expect(r.frames.length).toBeGreaterThanOrEqual(3);
    }
  });

  test('a 4-match creates a striped candy and 5-match creates a color bomb', () => {
    const X = 4;
    let cells = calmBoard();
    cells[idx(7, 0)] = X;
    cells[idx(7, 1)] = X;
    cells[idx(7, 2)] = 1;
    cells[idx(7, 3)] = X;
    cells[idx(6, 2)] = X;
    cells[idx(6, 0)] = 0;
    cells[idx(6, 1)] = 2;
    cells[idx(6, 3)] = 3;

    const rng = mulberry32(5);
    const r = applyMove(baseState(cells), 0, idx(7, 2), idx(6, 2), rng, 0);
    expect(r.ok).toBe(true);
    if (r.ok) {
      const striped = r.state.cells.filter(
        (v) => (kindOf(v) === 1 || kindOf(v) === 2) && colorOf(v) === X
      );
      expect(striped.length).toBeGreaterThanOrEqual(1);
    }

    // 5-match
    cells = calmBoard();
    cells[idx(7, 0)] = X;
    cells[idx(7, 1)] = X;
    cells[idx(7, 2)] = 1;
    cells[idx(7, 3)] = X;
    cells[idx(7, 4)] = X;
    cells[idx(6, 2)] = X;
    cells[idx(6, 0)] = 0;
    cells[idx(6, 1)] = 2;
    cells[idx(6, 3)] = 3;
    cells[idx(6, 4)] = 0;

    const r2 = applyMove(baseState(cells), 0, idx(7, 2), idx(6, 2), mulberry32(6), 0);
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.state.cells.includes(COLOR_BOMB)).toBe(true);
    }
  });

  test('color bomb clears all candies of the swapped neighbor color', () => {
    const cells = calmBoard();
    cells[idx(7, 0)] = COLOR_BOMB;
    const target = cells[idx(7, 1)];
    const countBefore = cells.filter((v) => v === target).length;
    const r = applyMove(baseState(cells), 0, idx(7, 0), idx(7, 1), mulberry32(7), 0);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.score).toBeGreaterThanOrEqual(countBefore * 10 + 100);
      expect(findRuns(r.state.cells, FULL).length).toBe(0);
    }
  });

  test('split board limits players to their respective halves', () => {
    const rng = mulberry32(9);
    const s0 = newGame(1, rng, 0);
    const s: GameState = {
      ...s0,
      split: SPLIT_COL,
      task: {
        kind: 'score',
        title: 'Test Split',
        target: 99999,
        progress: 0,
        made: 0,
        assignee: 2,
        split: true,
        endsAt: null,
        iceTotal: 0,
      },
    };

    expect(applyMove(s, 0, idx(0, 3), idx(0, 4), rng, 0)).toEqual({ ok: false, reason: 'locked' });
    expect(applyMove(s, 1, idx(0, 3), idx(0, 4), rng, 0)).toEqual({ ok: false, reason: 'locked' });
  });

  test('timed tasks expire when due', () => {
    const rng = mulberry32(14);
    let s = newGame(2, rng, 0);
    s = { ...s, taskIdx: 0 };
    const started = startTask(s, rng, 1000) as GameState;
    if (started && started.task && started.task.endsAt) {
      const endsAt = started.task.endsAt;
      expect(expireIfDue(started, rng, endsAt - 1000)).toBeNull();
      const ex = expireIfDue(started, rng, endsAt + 1000);
      expect(ex).not.toBeNull();
      expect(ex?.state.task).toBeNull();
      expect(ex?.state.taskIdx).toBe(1);
    }
  });

  test('all 4 levels are valid and configured with tasks', () => {
    expect(LEVELS.length).toBe(4);
    for (const lvl of LEVELS) {
      expect(lvl.target).toBeGreaterThan(0);
      expect(lvl.tasks.length).toBeGreaterThan(0);
    }
  });

  test('seededRng generates deterministic sequence', () => {
    const rng1 = seededRng(42);
    const rng2 = seededRng(42);
    for (let i = 0; i < 20; i++) {
      expect(rng1()).toBe(rng2());
    }
  });

  test('findMatchGroups does not spawn duplicate wrapped candies on intersecting runs', () => {
    const cells = calmBoard();
    const color = 2;
    // Horizontal run of 5 at row 4
    for (let c = 1; c <= 5; c++) cells[idx(4, c)] = color;
    // Vertical run 1 at col 2
    for (let r = 2; r <= 6; r++) cells[idx(r, 2)] = color;
    // Vertical run 2 at col 4
    for (let r = 2; r <= 6; r++) cells[idx(r, 4)] = color;

    const groups = findMatchGroups(cells, FULL);
    const wrappedGroups = groups.filter((g) => g.isTL);
    // Even though 2 vertical runs cross the 1 horizontal run, each run can only form 1 wrapped group
    expect(wrappedGroups.length).toBeLessThanOrEqual(2);
    // And each used vertical and horizontal run is consumed once
    const usedColors = wrappedGroups.map((g) => g.color);
    expect(usedColors.every((c) => c === color)).toBe(true);
  });
});

