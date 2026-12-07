export type WordCategoryKey = 'romantic' | 'funny' | 'adventure' | 'custom';

export interface WordCategory {
  key: WordCategoryKey;
  title: string;
  emoji: string;
  words: string[];
}

export const WORD_CATEGORIES: WordCategory[] = [
  {
    key: 'romantic',
    title: 'Romantic 💕',
    emoji: '💕',
    words: [
      'LOVE',
      'HEART',
      'KISS',
      'FOREVER',
      'HONEY',
      'SWEET',
      'ANGEL',
      'SMILE',
      'COUPLE',
      'DARLING',
      'DREAM',
      'ROMANCE',
      'PASSION',
      'EMBRACE',
      'ADORE',
      'CHERISH',
      'FLAME',
      'DEVOTION',
      'WARMTH',
      'BLISS',
      'BELOVED',
      'CUPID',
      'BEAUTY',
      'DEAR',
      'DESIRE',
      'FOND',
      'TENDER',
      'AFFECTION',
      'ALWAYS',
      'CANDLE',
      'ROSE',
      'HUG',
      'HEARTBEAT',
      'SOULMATE',
      'DATE',
      'SWEETIE',
      'LOVER',
      'AMOUR',
      'POEM',
      'SECRET',
      'PROMISE',
      'JOY',
      'MAGIC',
      'TRUST',
      'TRULY',
      'FAITHFUL',
      'DELIGHT',
      'LOVING',
      'SPARKS',
      'ETERNAL',
      'CARING',
      'GLOW',
      'HAPPY',
      'HEARTFELT',
      'BOND',
    ],
  },
  {
    key: 'funny',
    title: 'Funny 😂',
    emoji: '😂',
    words: [
      'SILLY',
      'GIGGLE',
      'LAUGH',
      'JOKE',
      'CRAZY',
      'CHUCKLE',
      'TICKLE',
      'SMILEY',
      'FUNNY',
      'FUN',
      'GOOFY',
      'BANANAS',
      'BLOOPER',
      'PRANK',
      'SNICKER',
      'ROFL',
      'WOW',
      'CLOWN',
      'DORK',
      'NONSENSE',
      'WACKY',
      'ZANY',
      'TEASE',
      'HUMOR',
      'BELLY',
      'COMEDY',
      'QUIRKY',
      'WHIMSICAL',
      'SNORT',
      'CHORTLE',
      'GAG',
      'FUNKY',
      'GOOFBALL',
      'LOONY',
      'RIDICULOUS',
      'JESTER',
      'BIZARRE',
      'SLAPSTICK',
      'PUN',
      'OOPS',
      'BOOP',
      'GOOF',
      'HAHA',
      'MUMBO',
      'JUMBO',
      'BAMBOOZLE',
      'WHOOPS',
      'DERP',
      'NUTTY',
      'KOOKY',
      'WOBBLE',
      'GIGGLES',
      'YUK',
      'HILARIOUS',
      'GUFFAW',
    ],
  },
  {
    key: 'adventure',
    title: 'Adventure 🗺️',
    emoji: '🗺️',
    words: [
      'TRAVEL',
      'JOURNEY',
      'SAFARI',
      'QUEST',
      'SUMMIT',
      'TRAIL',
      'COMPASS',
      'OCEAN',
      'EXPLORE',
      'TREK',
      'PEAK',
      'MAP',
      'VALLEY',
      'FOREST',
      'CANYON',
      'ISLAND',
      'MOUNTAIN',
      'VOLCANO',
      'EXPEDITION',
      'HERO',
      'LEGEND',
      'DESERT',
      'JUNGLE',
      'VOYAGE',
      'WILD',
      'PATH',
      'FRONTIER',
      'DISCOVER',
      'BRAVE',
      'HAZARD',
      'SAIL',
      'CROSSING',
      'HORIZON',
      'OUTDOORS',
      'RIVER',
      'CAVERN',
      'TENT',
      'CABIN',
      'CAMP',
      'BACKPACK',
      'LANDSCAPE',
      'RUNNER',
      'WAYFINDER',
      'CAVING',
      'SKYLINE',
      'WAVE',
      'CLIMB',
      'ESCAPE',
      'RESCUE',
      'VICTORY',
      'ACTION',
      'DARING',
      'RISK',
      'GLACIER',
      'BOLD',
    ],
  },
];

const DIRECTIONS = [
  [0, 1],   // Right
  [1, 0],   // Down
  [1, 1],   // Diagonal Down-Right
  [-1, 1],  // Diagonal Up-Right
  [0, -1],  // Left
  [-1, 0],  // Up
  [-1, -1], // Diagonal Up-Left
  [1, -1],  // Diagonal Down-Left
];

export interface WordSearchGridResult {
  grid: string[];
  gridSize: number;
  placedWords: string[];
  wordCellsMap: Record<string, number[]>;
}

export function generateWordSearchGrid(
  rawWords: string[],
  gridSize: number = 10
): WordSearchGridResult {
  const grid: (string | null)[][] = Array.from({ length: gridSize }, () =>
    Array(gridSize).fill(null)
  );

  // Filter and normalize words to uppercase letters
  const validWords = Array.from(
    new Set(
      rawWords
        .map((w) => w.toUpperCase().replace(/[^A-Z]/g, ''))
        .filter((w) => w.length >= 2 && w.length <= gridSize)
    )
  );

  // Sort words by length descending for better grid fitting
  validWords.sort((a, b) => b.length - a.length);

  const placedWords: string[] = [];
  const wordCellsMap: Record<string, number[]> = {};

  for (const word of validWords) {
    let placed = false;
    // Try placing in random positions and directions up to 100 times
    const attempts = 120;

    for (let i = 0; i < attempts && !placed; i++) {
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const dr = dir[0];
      const dc = dir[1];

      const startRow = Math.floor(Math.random() * gridSize);
      const startCol = Math.floor(Math.random() * gridSize);

      const endRow = startRow + dr * (word.length - 1);
      const endCol = startCol + dc * (word.length - 1);

      if (
        endRow >= 0 &&
        endRow < gridSize &&
        endCol >= 0 &&
        endCol < gridSize
      ) {
        let canPlace = true;
        for (let k = 0; k < word.length; k++) {
          const r = startRow + dr * k;
          const c = startCol + dc * k;
          const cellVal = grid[r][c];
          if (cellVal !== null && cellVal !== word[k]) {
            canPlace = false;
            break;
          }
        }

        if (canPlace) {
          const indices: number[] = [];
          for (let k = 0; k < word.length; k++) {
            const r = startRow + dr * k;
            const c = startCol + dc * k;
            grid[r][c] = word[k];
            indices.push(r * gridSize + c);
          }
          placedWords.push(word);
          wordCellsMap[word] = indices;
          placed = true;
        }
      }
    }
  }

  // Fill empty cells with random A-Z letters
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const flatGrid: string[] = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === null) {
        const randomChar = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
        grid[r][c] = randomChar;
      }
      flatGrid.push(grid[r][c]!);
    }
  }

  return {
    grid: flatGrid,
    gridSize,
    placedWords,
    wordCellsMap,
  };
}

/**
 * Checks whether a selection of cell indices forms a valid straight line
 * and matches one of the target words (forward or reverse).
 */
export function checkSelectedLineMatch(
  selectedIndices: number[],
  grid: string[],
  gridSize: number,
  targetWords: string[]
): { isMatch: boolean; word: string | null; cellIndices: number[] } {
  if (selectedIndices.length < 2) {
    return { isMatch: false, word: null, cellIndices: [] };
  }

  const start = selectedIndices[0];
  const end = selectedIndices[selectedIndices.length - 1];

  const startR = Math.floor(start / gridSize);
  const startC = start % gridSize;
  const endR = Math.floor(end / gridSize);
  const endC = end % gridSize;

  const dr = endR - startR;
  const dc = endC - startC;

  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return { isMatch: false, word: null, cellIndices: [] };

  const stepR = dr === 0 ? 0 : dr / steps;
  const stepC = dc === 0 ? 0 : dc / steps;

  // Verify straight line (dx and dy must be 0 or equal in magnitude)
  if (
    stepR !== 0 &&
    stepC !== 0 &&
    Math.abs(stepR) !== 1 &&
    Math.abs(stepC) !== 1
  ) {
    return { isMatch: false, word: null, cellIndices: [] };
  }

  const lineIndices: number[] = [];
  let currentLetters = '';

  for (let i = 0; i <= steps; i++) {
    const r = Math.round(startR + stepR * i);
    const c = Math.round(startC + stepC * i);
    const index = r * gridSize + c;
    lineIndices.push(index);
    currentLetters += grid[index] || '';
  }

  const reversedLetters = currentLetters.split('').reverse().join('');

  for (const word of targetWords) {
    const cleanWord = word.toUpperCase();
    if (currentLetters === cleanWord || reversedLetters === cleanWord) {
      return {
        isMatch: true,
        word: cleanWord,
        cellIndices: lineIndices,
      };
    }
  }

  return { isMatch: false, word: null, cellIndices: [] };
}

/**
 * Randomly selects `count` unique words from the input category word pool without repeats.
 */
export function pickRandomWords(categoryWords: string[], count: number): string[] {
  if (!categoryWords || categoryWords.length === 0) return [];
  const pool = [...categoryWords];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}
