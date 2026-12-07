export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

/**
 * Unbiased Fisher-Yates shuffle algorithm.
 */
export function fisherYatesShuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function isFixedCell(puzzle: string, row: number, col: number): boolean {
  const index = row * 9 + col;
  return puzzle && index >= 0 && index < puzzle.length ? puzzle[index] !== '0' : false;
}

export function isValid(board: number[], row: number, col: number, num: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row * 9 + i] === num) return false;
    if (board[i * 9 + col] === num) return false;
  }
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (board[(startRow + r) * 9 + (startCol + c)] === num) return false;
    }
  }
  return true;
}

/**
 * Minimum Remaining Values (MRV) Heuristic:
 * Finds the empty cell with the fewest candidate options.
 * If a cell has 0 valid options, returns immediately to prune dead branches.
 */
function getBestEmptyCell(board: number[]): { index: number; validNums: number[] } | null {
  let bestIndex = -1;
  let minCount = 10;
  let bestValidNums: number[] = [];

  for (let i = 0; i < 81; i++) {
    if (board[i] === 0) {
      const row = Math.floor(i / 9);
      const col = i % 9;
      const validNums: number[] = [];
      for (let num = 1; num <= 9; num++) {
        if (isValid(board, row, col, num)) {
          validNums.push(num);
        }
      }

      if (validNums.length === 0) {
        // Immediate dead end -> prune branch!
        return { index: i, validNums: [] };
      }

      if (validNums.length < minCount) {
        minCount = validNums.length;
        bestIndex = i;
        bestValidNums = validNums;
        if (minCount === 1) break; // Forced move (1 choice)
      }
    }
  }

  if (bestIndex === -1) return null; // Board is complete!
  return { index: bestIndex, validNums: bestValidNums };
}

export function solveSudoku(board: number[]): boolean {
  const best = getBestEmptyCell(board);
  if (!best) return true; // Board is full
  if (best.validNums.length === 0) return false; // Dead end

  const nums = fisherYatesShuffle(best.validNums);
  for (const num of nums) {
    board[best.index] = num;
    if (solveSudoku(board)) return true;
    board[best.index] = 0;
  }
  return false;
}

/**
 * Counts solutions for a given board up to a limit (default 2).
 * Uses MRV heuristic for fast uniqueness verification.
 */
export function countSolutions(board: number[], limit = 2): number {
  let count = 0;

  function helper(b: number[]): boolean {
    const best = getBestEmptyCell(b);
    if (!best) {
      count++;
      return count >= limit;
    }
    if (best.validNums.length === 0) return false;

    for (const num of best.validNums) {
      b[best.index] = num;
      if (helper(b)) return true;
      b[best.index] = 0;
    }
    return false;
  }

  helper([...board]);
  return count;
}

/**
 * Generates a valid Sudoku puzzle guaranteed to have a unique solution.
 * Employs MRV heuristic and searches candidate cells across the entire board.
 * Easy: ~34 removed (47 clues)
 * Medium: ~42 removed (39 clues)
 * Hard: ~49 removed (32 clues)
 * Expert: ~54 removed (27 clues)
 */
export function generatePuzzle(difficulty: Difficulty): { puzzle: string; solution: string } {
  const board = new Array(81).fill(0);
  solveSudoku(board);
  const solution = board.join('');

  const puzzleArr = [...board];

  let removeCount = 36;
  if (difficulty === 'easy') removeCount = 34;
  else if (difficulty === 'medium') removeCount = 42;
  else if (difficulty === 'hard') removeCount = 49;
  else if (difficulty === 'expert') removeCount = 54;

  const indices = fisherYatesShuffle(Array.from({ length: 81 }, (_, i) => i));

  let removed = 0;
  // Time budget so a slow phone never freezes for long; we keep whatever was removed so far.
  const deadline = Date.now() + 1500;

  // Iterate across all 81 candidate cells to meet target difficulty
  for (const idx of indices) {
    if (removed >= removeCount) break;
    if (Date.now() > deadline) break;
    const temp = puzzleArr[idx];
    puzzleArr[idx] = 0;

    // Verify the board still has strictly 1 unique solution
    if (countSolutions(puzzleArr, 2) !== 1) {
      puzzleArr[idx] = temp; // Restore cell if puzzle becomes ambiguous
    } else {
      removed++;
    }
  }

  const puzzle = puzzleArr.join('');
  return { puzzle, solution };
}

/**
 * Formats seconds into 00:06 (mm:ss) style.
 */
export function formatSudokuTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Returns all 20 peer cell indices sharing row, col, or 3x3 box with cell index.
 */
export function getPeerIndices(index: number): number[] {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;

  const peers = new Set<number>();

  for (let i = 0; i < 9; i++) {
    peers.add(row * 9 + i);
    peers.add(i * 9 + col);
  }

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      peers.add((startRow + r) * 9 + (startCol + c));
    }
  }

  peers.delete(index);
  return Array.from(peers);
}

/**
 * Automatically clears a digit from candidate notes in the same row, column, and 3x3 box.
 */
export function clearPeerNotes(
  notes: Record<number | string, number[]>,
  index: number,
  digit: number
): Record<string, number[]> {
  const peerIndices = getPeerIndices(index);
  const peerSet = new Set(peerIndices);
  const updated: Record<string, number[]> = {};

  for (const key of Object.keys(notes)) {
    const idx = Number(key);
    const list = notes[key] || [];
    if (peerSet.has(idx) && list.includes(digit)) {
      const filtered = list.filter((d) => d !== digit);
      if (filtered.length > 0) {
        updated[key] = filtered;
      }
    } else if (list.length > 0 && idx !== index) {
      updated[key] = list;
    }
  }

  return updated;
}

/**
 * Returns any cells in the same row, col, or box that contain the same digit.
 */
export function getConflictingCells(
  boardValues: (string | number)[],
  index: number,
  digit: number
): number[] {
  const peers = getPeerIndices(index);
  const conflicts: number[] = [];
  const digitStr = String(digit);

  for (const peerIdx of peers) {
    if (String(boardValues[peerIdx]) === digitStr) {
      conflicts.push(peerIdx);
    }
  }

  return conflicts;
}

/**
 * Checks if placing a correct digit at index completes its row, col, or 3x3 box.
 * Used for the +20 PvP completion bonuses.
 */
export function checkLineCompletions(
  boardValues: (string | number)[],
  solution: string,
  index: number
): {
  rowCompleted: boolean;
  colCompleted: boolean;
  boxCompleted: boolean;
  bonusPoints: number;
} {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;

  // Check row
  let rowCompleted = true;
  for (let c = 0; c < 9; c++) {
    const idx = row * 9 + c;
    if (String(boardValues[idx]) !== solution[idx]) {
      rowCompleted = false;
      break;
    }
  }

  // Check col
  let colCompleted = true;
  for (let r = 0; r < 9; r++) {
    const idx = r * 9 + col;
    if (String(boardValues[idx]) !== solution[idx]) {
      colCompleted = false;
      break;
    }
  }

  // Check box
  let boxCompleted = true;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = (startRow + r) * 9 + (startCol + c);
      if (String(boardValues[idx]) !== solution[idx]) {
        boxCompleted = false;
        break;
      }
    }
  }

  let bonusPoints = 0;
  if (rowCompleted) bonusPoints += 20;
  if (colCompleted) bonusPoints += 20;
  if (boxCompleted) bonusPoints += 20;

  return { rowCompleted, colCompleted, boxCompleted, bonusPoints };
}

/**
 * Hides note digits that already appear in the same row, column or box on the board.
 * Keeps notes tidy even when the OTHER player placed the digit (multiplayer).
 */
export function filterNotesAgainstBoard(
  notes: Record<number | string, number[]>,
  board: string
): Record<string, number[]> {
  const result: Record<string, number[]> = {};
  for (const key of Object.keys(notes)) {
    const list = notes[key] || [];
    if (list.length === 0) continue;
    const idx = Number(key);
    if (board[idx] && board[idx] !== '0') continue;
    const used = new Set<number>();
    for (const peer of getPeerIndices(idx)) {
      const v = Number(board[peer]);
      if (v >= 1 && v <= 9) used.add(v);
    }
    const filtered = list.filter((d) => !used.has(d));
    if (filtered.length > 0) result[key] = filtered;
  }
  return result;
}
