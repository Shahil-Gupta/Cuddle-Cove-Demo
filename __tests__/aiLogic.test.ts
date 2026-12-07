import {
  checkTTTWinner,
  getTTTAIMove,
  getRPSAIMove,
  RPSChoice,
} from '../src/screens/GameScreen/services/aiLogic';

describe('TicTacToe AI & Winner Logic (aiLogic)', () => {
  describe('checkTTTWinner', () => {
    it('should return null for an empty board', () => {
      const board = Array(9).fill(null);
      expect(checkTTTWinner(board)).toBeNull();
    });

    it('should detect horizontal win for X (top row)', () => {
      const board = ['X', 'X', 'X', 'O', null, 'O', null, null, null];
      expect(checkTTTWinner(board)).toBe('X');
    });

    it('should detect horizontal win for O (middle row)', () => {
      const board = ['X', null, 'X', 'O', 'O', 'O', null, 'X', null];
      expect(checkTTTWinner(board)).toBe('O');
    });

    it('should detect vertical win for X (first column)', () => {
      const board = ['X', 'O', null, 'X', 'O', null, 'X', null, null];
      expect(checkTTTWinner(board)).toBe('X');
    });

    it('should detect diagonal win for O (top-left to bottom-right)', () => {
      const board = ['O', 'X', 'X', null, 'O', 'X', null, null, 'O'];
      expect(checkTTTWinner(board)).toBe('O');
    });

    it('should detect diagonal win for X (top-right to bottom-left)', () => {
      const board = ['O', 'O', 'X', null, 'X', null, 'X', null, null];
      expect(checkTTTWinner(board)).toBe('X');
    });

    it('should detect a draw when board is full and no winner', () => {
      const board = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
      expect(checkTTTWinner(board)).toBe('draw');
    });

    it('should return null for an in-progress game without a winner', () => {
      const board = ['X', 'O', 'X', null, 'O', null, null, null, null];
      expect(checkTTTWinner(board)).toBeNull();
    });
  });

  describe('getTTTAIMove (Minimax & AI)', () => {
    it('should return -1 when the board is completely full', () => {
      const fullBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
      expect(getTTTAIMove(fullBoard, 'O', 'impossible')).toBe(-1);
    });

    it('should pick the winning move when available for AI (impossible)', () => {
      // AI is 'O'. AI has [0] and [1], index 2 is empty -> AI must pick 2 to win!
      const board = ['O', 'O', null, 'X', 'X', null, null, null, null];
      expect(getTTTAIMove(board, 'O', 'impossible')).toBe(2);
    });

    it('should pick the winning move when available for X AI', () => {
      // AI is 'X'. AI has [3] and [4], index 5 is empty -> AI must pick 5 to win!
      const board = ['O', 'O', null, 'X', 'X', null, null, null, null];
      expect(getTTTAIMove(board, 'X', 'impossible')).toBe(5);
    });

    it('should block immediate player win when player is about to win (impossible)', () => {
      // Player 'X' has [0] and [1], index 2 is empty. AI is 'O'.
      // AI must pick 2 to block 'X' from winning!
      const board = ['X', 'X', null, 'O', null, null, null, null, null];
      expect(getTTTAIMove(board, 'O', 'impossible')).toBe(2);
    });

    it('should block diagonal player win', () => {
      // Player 'X' has [0] and [4]. AI is 'O'. AI must pick 8 to block!
      const board = ['X', 'O', null, null, 'X', null, null, null, null];
      expect(getTTTAIMove(board, 'O', 'impossible')).toBe(8);
    });

    it('should prefer center cell on medium difficulty if center is free', () => {
      const board = [null, null, null, null, null, null, null, null, null];
      expect(getTTTAIMove(board, 'O', 'medium')).toBe(4);
    });

    it('should return a valid empty cell index on easy difficulty', () => {
      const board = ['X', 'O', 'X', null, 'O', null, null, null, null];
      const move = getTTTAIMove(board, 'X', 'easy');
      expect(board[move]).toBeNull();
    });
  });

  describe('getRPSAIMove', () => {
    const VALID_CHOICES: RPSChoice[] = ['rock', 'paper', 'scissors'];

    it('should return a valid choice for beginner personality', () => {
      const move = getRPSAIMove([], 'beginner');
      expect(VALID_CHOICES).toContain(move);
    });

    it('should counter most frequent player move in normal personality', () => {
      // Player chose 'rock' 3 times -> Normal AI counters with 'paper'
      const history: RPSChoice[] = ['rock', 'rock', 'rock'];
      const move = getRPSAIMove(history, 'normal');
      expect(move).toBe('paper');
    });

    it('should counter repeat player move in smart/adaptive personality', () => {
      // Player repeated 'scissors' twice -> AI counters with 'rock'
      const history: RPSChoice[] = ['paper', 'scissors', 'scissors'];
      const move = getRPSAIMove(history, 'smart');
      expect(move).toBe('rock');
    });
  });
});
