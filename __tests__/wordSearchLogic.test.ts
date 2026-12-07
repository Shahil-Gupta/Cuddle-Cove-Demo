import {
  generateWordSearchGrid,
  checkSelectedLineMatch,
  pickRandomWords,
  WORD_CATEGORIES,
} from '../src/screens/GameScreen/services/wordSearchLogic';

describe('Word Search Game Logic (wordSearchLogic)', () => {
  describe('generateWordSearchGrid', () => {
    it('generates a grid of specified size (10x10) with 100 letters', () => {
      const words = ['LOVE', 'HEART', 'KISS'];
      const result = generateWordSearchGrid(words, 10);

      expect(result.gridSize).toBe(10);
      expect(result.grid).toHaveLength(100);
      expect(result.placedWords.length).toBeGreaterThan(0);
    });

    it('placed words match cells in wordCellsMap correctly', () => {
      const words = ['ROMANCE', 'ALWAYS'];
      const result = generateWordSearchGrid(words, 8);

      for (const word of result.placedWords) {
        const indices = result.wordCellsMap[word];
        expect(indices).toBeDefined();
        expect(indices.length).toBe(word.length);

        // Verify letters in flat grid match the placed word
        const reconstructed = indices.map((idx) => result.grid[idx]).join('');
        expect(reconstructed).toBe(word);
      }
    });

    it('filters out invalid or non-alphabetic characters in input words', () => {
      const words = ['L-O-V-E', 'HEART!!', 'a']; // 'a' is length 1, skipped
      const result = generateWordSearchGrid(words, 10);

      expect(result.placedWords).toContain('LOVE');
      expect(result.placedWords).toContain('HEART');
      expect(result.placedWords).not.toContain('a');
    });
  });

  describe('checkSelectedLineMatch', () => {
    const gridSize = 5;
    // Create a 5x5 board where row 0 contains H E A R T
    const grid = [
      'H', 'E', 'A', 'R', 'T',
      'X', 'O', 'Y', 'Z', 'W',
      'A', 'B', 'V', 'C', 'D',
      'E', 'F', 'G', 'E', 'H',
      'I', 'J', 'K', 'L', 'M',
    ];
    const targetWords = ['HEART', 'LOVE'];

    it('detects forward straight line horizontal word match', () => {
      // Row 0 indices: 0, 1, 2, 3, 4
      const selectedIndices = [0, 1, 2, 3, 4];
      const result = checkSelectedLineMatch(selectedIndices, grid, gridSize, targetWords);

      expect(result.isMatch).toBe(true);
      expect(result.word).toBe('HEART');
      expect(result.cellIndices).toEqual([0, 1, 2, 3, 4]);
    });

    it('detects reverse straight line horizontal word match', () => {
      // Row 0 indices in reverse: 4, 3, 2, 1, 0 -> TRAEH -> matches HEART in reverse
      const selectedIndices = [4, 3, 2, 1, 0];
      const result = checkSelectedLineMatch(selectedIndices, grid, gridSize, targetWords);

      expect(result.isMatch).toBe(true);
      expect(result.word).toBe('HEART');
    });

    it('returns false when selection length is less than 2', () => {
      const result = checkSelectedLineMatch([0], grid, gridSize, targetWords);
      expect(result.isMatch).toBe(false);
      expect(result.word).toBeNull();
    });

    it('returns false when selected line letters do not match any target word', () => {
      const selectedIndices = [5, 6, 7, 8, 9]; // X O Y Z W
      const result = checkSelectedLineMatch(selectedIndices, grid, gridSize, targetWords);
      expect(result.isMatch).toBe(false);
      expect(result.word).toBeNull();
    });
  });

  describe('pickRandomWords', () => {
    const romanticCategory = WORD_CATEGORIES.find((c) => c.key === 'romantic')!;

    it('picks requested count of unique words from category pool', () => {
      const picked = pickRandomWords(romanticCategory.words, 6);

      expect(picked).toHaveLength(6);
      const uniquePicked = new Set(picked);
      expect(uniquePicked.size).toBe(6);
    });

    it('handles count larger than pool size gracefully', () => {
      const smallPool = ['ONE', 'TWO', 'THREE'];
      const picked = pickRandomWords(smallPool, 10);

      expect(picked).toHaveLength(3);
    });

    it('returns empty array when input pool is empty', () => {
      expect(pickRandomWords([], 5)).toEqual([]);
    });
  });
});
