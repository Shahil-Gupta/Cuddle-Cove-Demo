// Smart Computer AI Algorithms for Games

// ==================== 1. TIC TAC TOE AI (Minimax & Difficulties) ====================

type TTTBoard = (string | null)[];

const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6],           // Diagonals
];

export function checkTTTWinner(board: TTTBoard): 'X' | 'O' | 'draw' | null {
  for (const [a, b, c] of TTT_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as 'X' | 'O';
    }
  }
  if (board.every((cell) => cell !== null)) return 'draw';
  return null;
}

export type TTTDifficulty = 'easy' | 'medium' | 'hard' | 'impossible';

export function getTTTAIMove(
  board: TTTBoard,
  aiSymbol: 'X' | 'O',
  difficulty: TTTDifficulty
): number {
  const emptyIndices = board
    .map((val, idx) => (val === null ? idx : null))
    .filter((idx): idx is number => idx !== null);

  if (emptyIndices.length === 0) return -1;

  const playerSymbol = aiSymbol === 'X' ? 'O' : 'X';

  // Easy: Mostly random (80% random, 20% block immediate win)
  if (difficulty === 'easy') {
    if (Math.random() < 0.8) {
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
  }

  // Medium: Check immediate winning moves or immediate block
  if (difficulty === 'easy' || difficulty === 'medium') {
    // 1. Can AI win right now?
    for (const idx of emptyIndices) {
      const copy = [...board];
      copy[idx] = aiSymbol;
      if (checkTTTWinner(copy) === aiSymbol) return idx;
    }
    // 2. Can Player win right now? Block!
    for (const idx of emptyIndices) {
      const copy = [...board];
      copy[idx] = playerSymbol;
      if (checkTTTWinner(copy) === playerSymbol) return idx;
    }
    if (difficulty === 'medium') {
      // Prioritize center if available
      if (board[4] === null) return 4;
      return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }
  }

  // Hard & Impossible: Minimax algorithm
  let bestScore = -Infinity;
  let bestMove = emptyIndices[0];

  for (const idx of emptyIndices) {
    const copy = [...board];
    copy[idx] = aiSymbol;
    const score = minimax(copy, 0, false, aiSymbol, playerSymbol, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }

  // On 'hard', occasionally make a small sub-optimal choice (15% chance)
  if (difficulty === 'hard' && Math.random() < 0.15 && emptyIndices.length > 2) {
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  return bestMove;
}

function minimax(
  board: TTTBoard,
  depth: number,
  isMaximizing: boolean,
  aiSymbol: 'X' | 'O',
  playerSymbol: 'X' | 'O',
  alpha: number,
  beta: number
): number {
  const winner = checkTTTWinner(board);
  if (winner === aiSymbol) return 10 - depth;
  if (winner === playerSymbol) return depth - 10;
  if (winner === 'draw') return 0;

  const emptyIndices = board
    .map((val, idx) => (val === null ? idx : null))
    .filter((idx): idx is number => idx !== null);

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const idx of emptyIndices) {
      board[idx] = aiSymbol;
      const evaluation = minimax(board, depth + 1, false, aiSymbol, playerSymbol, alpha, beta);
      board[idx] = null;
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, maxEval);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const idx of emptyIndices) {
      board[idx] = playerSymbol;
      const evaluation = minimax(board, depth + 1, true, aiSymbol, playerSymbol, alpha, beta);
      board[idx] = null;
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, minEval);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

// ==================== 2. ROCK PAPER SCISSORS AI (Pattern Analyzer) ====================

export type RPSChoice = 'rock' | 'paper' | 'scissors';
export type RPSPersonality = 'beginner' | 'normal' | 'smart' | 'adaptive';

const COUNTERS: Record<RPSChoice, RPSChoice> = {
  rock: 'paper',
  paper: 'scissors',
  scissors: 'rock',
};

export function getRPSAIMove(
  playerHistory: RPSChoice[],
  personality: RPSPersonality
): RPSChoice {
  const CHOICES: RPSChoice[] = ['rock', 'paper', 'scissors'];

  if (playerHistory.length === 0 || personality === 'beginner') {
    return CHOICES[Math.floor(Math.random() * CHOICES.length)];
  }

  // Normal: Counter player's most frequent move
  if (personality === 'normal') {
    const counts = { rock: 0, paper: 0, scissors: 0 };
    playerHistory.forEach((c) => counts[c]++);
    let mostFrequent: RPSChoice = 'rock';
    if (counts.paper > counts.rock && counts.paper >= counts.scissors) mostFrequent = 'paper';
    if (counts.scissors > counts.rock && counts.scissors > counts.paper) mostFrequent = 'scissors';

    return COUNTERS[mostFrequent];
  }

  // Smart & Adaptive: Detect recent switching patterns or repeat tendencies
  const lastChoice = playerHistory[playerHistory.length - 1];

  // Check if player tends to repeat choices
  const isRepeater = playerHistory.length >= 2 && playerHistory[playerHistory.length - 2] === lastChoice;

  if (isRepeater) {
    // Counter the repeated choice!
    return COUNTERS[lastChoice];
  }

  // Predict player will switch to what counters the computer's last move
  return COUNTERS[CHOICES[Math.floor(Math.random() * CHOICES.length)]];
}
