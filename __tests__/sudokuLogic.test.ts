import {
  isFixedCell,
  isValid,
  solveSudoku,
  generatePuzzle,
  Difficulty,
  formatSudokuTime,
  getPeerIndices,
  clearPeerNotes,
  getConflictingCells,
  checkLineCompletions,
} from '../src/utils/sudokuLogic';

describe('Sudoku Logic Utilities (sudokuLogic)', () => {
  describe('isFixedCell', () => {
    const samplePuzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

    it('should return true for a cell with a non-zero fixed digit in puzzle', () => {
      // Row 0, Col 0 is '5'
      expect(isFixedCell(samplePuzzle, 0, 0)).toBe(true);
      // Row 0, Col 1 is '3'
      expect(isFixedCell(samplePuzzle, 0, 1)).toBe(true);
    });

    it('should return false for an empty cell ("0") in puzzle', () => {
      // Row 0, Col 2 is '0'
      expect(isFixedCell(samplePuzzle, 0, 2)).toBe(false);
    });

    it('should return false for out-of-range coordinates or empty string', () => {
      expect(isFixedCell('', 0, 0)).toBe(false);
      expect(isFixedCell(samplePuzzle, 10, 0)).toBe(false);
      expect(isFixedCell(samplePuzzle, -1, 0)).toBe(false);
    });
  });

  describe('isValid', () => {
    it('should return true when placing a valid digit in row, col, and 3x3 box', () => {
      const board = new Array(81).fill(0);
      // Place 5 at (0,0)
      board[0] = 5;
      // Check if placing 3 at (0,1) is valid
      expect(isValid(board, 0, 1, 3)).toBe(true);
    });

    it('should return false if digit already exists in the same row', () => {
      const board = new Array(81).fill(0);
      board[0 * 9 + 0] = 5; // Row 0, Col 0 = 5
      // Attempting to place 5 at (0, 4) in same row
      expect(isValid(board, 0, 4, 5)).toBe(false);
    });

    it('should return false if digit already exists in the same column', () => {
      const board = new Array(81).fill(0);
      board[0 * 9 + 3] = 7; // Row 0, Col 3 = 7
      // Attempting to place 7 at (5, 3) in same column
      expect(isValid(board, 5, 3, 7)).toBe(false);
    });

    it('should return false if digit already exists in the same 3x3 subgrid box', () => {
      const board = new Array(81).fill(0);
      board[1 * 9 + 1] = 9; // Row 1, Col 1 = 9 (Top-Left Box)
      // Attempting to place 9 at (2, 2) in same top-left 3x3 box
      expect(isValid(board, 2, 2, 9)).toBe(false);
    });
  });

  describe('solveSudoku', () => {
    it('should solve a blank 81-cell board in place and return true', () => {
      const board = new Array(81).fill(0);
      const solved = solveSudoku(board);

      expect(solved).toBe(true);
      // Verify no zeros remain
      expect(board.every((num) => num >= 1 && num <= 9)).toBe(true);

      // Verify row uniqueness
      for (let r = 0; r < 9; r++) {
        const rowNums = new Set(board.slice(r * 9, (r + 1) * 9));
        expect(rowNums.size).toBe(9);
      }
    });

    it('should return false for an impossible board configuration', () => {
      const board = new Array(81).fill(0);
      // Put conflicting numbers in row 0
      board[0] = 1;
      board[1] = 1; // Double 1s in same row violates rules
      expect(isValid(board, 0, 1, 1)).toBe(false);
    });
  });

  describe('generatePuzzle', () => {
    const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

    difficulties.forEach((diff) => {
      it(`should generate a valid puzzle and solution for ${diff} difficulty`, () => {
        const { puzzle, solution } = generatePuzzle(diff);

        // Check string lengths
        expect(puzzle).toHaveLength(81);
        expect(solution).toHaveLength(81);

        // Solution must have no '0's
        expect(solution.includes('0')).toBe(false);

        // Puzzle must contain some '0's for player to fill
        expect(puzzle.includes('0')).toBe(true);

        // Every fixed digit in puzzle must match solution at the same index
        for (let i = 0; i < 81; i++) {
          if (puzzle[i] !== '0') {
            expect(puzzle[i]).toBe(solution[i]);
          }
        }
      });
    });
  });

  describe('formatSudokuTime', () => {
    it('should format seconds into 00:06 style mm:ss', () => {
      expect(formatSudokuTime(6)).toBe('00:06');
      expect(formatSudokuTime(0)).toBe('00:00');
      expect(formatSudokuTime(65)).toBe('01:05');
      expect(formatSudokuTime(600)).toBe('10:00');
    });
  });

  describe('getPeerIndices', () => {
    it('should return exactly 20 peer cells for index 0', () => {
      const peers = getPeerIndices(0);
      expect(peers).toHaveLength(20);
      expect(peers).not.toContain(0);
      // Row 0 peers: 1-8
      expect(peers).toContain(1);
      expect(peers).toContain(8);
      // Col 0 peers: 9, 18, 27, 36, 45, 54, 63, 72
      expect(peers).toContain(9);
      expect(peers).toContain(72);
      // Box peers: 10, 11, 19, 20
      expect(peers).toContain(10);
      expect(peers).toContain(20);
    });
  });

  describe('clearPeerNotes', () => {
    it('should remove candidate digit from peer cells', () => {
      const notes = {
        '1': [3, 5, 7],
        '9': [5, 9],
        '80': [5, 8], // not a peer of 0
      };
      const updated = clearPeerNotes(notes, 0, 5);
      expect(updated['1']).toEqual([3, 7]);
      expect(updated['9']).toEqual([9]);
      expect(updated['80']).toEqual([5, 8]);
    });
  });

  describe('getConflictingCells', () => {
    it('should detect duplicate digits in peer cells', () => {
      const board = new Array(81).fill('0');
      board[0] = '5';
      board[4] = '5'; // same row
      board[10] = '5'; // same box
      const conflicts = getConflictingCells(board, 0, 5);
      expect(conflicts).toContain(4);
      expect(conflicts).toContain(10);
      expect(conflicts).not.toContain(0);
    });
  });

  describe('checkLineCompletions', () => {
    it('should detect when row, column, or box is completed', () => {
      const solution = '123456789'.repeat(9);
      const board = solution.split('');
      // Blank out cell 0
      board[0] = '0';
      // Fill cell 0 with correct digit
      board[0] = '1';

      const res = checkLineCompletions(board, solution, 0);
      expect(res.rowCompleted).toBe(true);
      expect(res.colCompleted).toBe(true);
      expect(res.boxCompleted).toBe(true);
      expect(res.bonusPoints).toBe(60);
    });
  });
});
