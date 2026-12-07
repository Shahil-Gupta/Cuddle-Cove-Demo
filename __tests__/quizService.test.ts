import { calculateQuestionMatch } from '../src/services/quizService';
import { QuizQuestion } from '../src/types/quiz';

describe('Quiz Service - calculateQuestionMatch', () => {
  describe('Match Mode', () => {
    const question: QuizQuestion = {
      id: 'q1',
      type: 'multiple_choice',
      mode: 'match',
      text: 'Favorite color?',
      options: ['Red', 'Blue', 'Green'],
    };

    it('returns true when both players select the same option', () => {
      expect(calculateQuestionMatch(question, 'Blue', 'Blue')).toBe(true);
      expect(calculateQuestionMatch(question, 'blue', 'BLUE')).toBe(true);
    });

    it('returns false when players select different options', () => {
      expect(calculateQuestionMatch(question, 'Red', 'Blue')).toBe(false);
    });

    it('returns false when either answer is missing', () => {
      expect(calculateQuestionMatch(question, null, 'Blue')).toBe(false);
      expect(calculateQuestionMatch(question, 'Red', undefined)).toBe(false);
    });
  });

  describe('Open Text Matching', () => {
    const openQuestion: QuizQuestion = {
      id: 'q2',
      type: 'open_text',
      mode: 'match',
      text: 'Where was our first date?',
    };

    it('returns true for exact string match ignoring case and extra whitespace', () => {
      expect(calculateQuestionMatch(openQuestion, 'Central Park', '  central park  ')).toBe(true);
    });

    it('returns false for substring occurrences like "no" vs "know"', () => {
      expect(calculateQuestionMatch(openQuestion, 'no', 'know')).toBe(false);
    });
  });

  describe('Slider Matching', () => {
    const sliderQuestion: QuizQuestion = {
      id: 'q3',
      type: 'slider',
      mode: 'match',
      text: 'Rate your happiness today',
      min: 1,
      max: 10,
    };

    it('returns true if values are within 1 point of each other', () => {
      expect(calculateQuestionMatch(sliderQuestion, 8, 9)).toBe(true);
      expect(calculateQuestionMatch(sliderQuestion, 5, 4)).toBe(true);
      expect(calculateQuestionMatch(sliderQuestion, 7, 7)).toBe(true);
    });

    it('returns false if values differ by more than 1 point', () => {
      expect(calculateQuestionMatch(sliderQuestion, 5, 7)).toBe(false);
      expect(calculateQuestionMatch(sliderQuestion, 2, 10)).toBe(false);
    });
  });

  describe('Guess Mode', () => {
    const guessQuestion: QuizQuestion = {
      id: 'q4',
      type: 'guess',
      mode: 'guess',
      text: 'What is partner’s favorite food?',
      options: ['Pizza', 'Sushi', 'Tacos'],
      correctAnswer: 'Sushi',
    };

    it('validates player guess against correctAnswer when present', () => {
      expect(calculateQuestionMatch(guessQuestion, 'Sushi', 'Pizza')).toBe(true);
      expect(calculateQuestionMatch(guessQuestion, 'Pizza', 'Sushi')).toBe(false);
    });
  });

  describe('extractQuizIdFromInput', () => {
    const { extractQuizIdFromInput } = require('../src/services/quizService');

    it('extracts quiz ID from https:// URL with query parameter', () => {
      expect(extractQuizIdFromInput('https://mylove.app/quiz?id=qz_abc123')).toBe('qz_abc123');
    });

    it('extracts quiz ID from custom deep link', () => {
      expect(extractQuizIdFromInput('mylove://quiz?id=qz_abc123')).toBe('qz_abc123');
    });

    it('extracts quiz ID from URL path', () => {
      expect(extractQuizIdFromInput('https://mylove.app/quiz/qz_xyz999')).toBe('qz_xyz999');
    });

    it('returns trimmed raw ID if input is not a URL', () => {
      expect(extractQuizIdFromInput('  qz_special_42  ')).toBe('qz_special_42');
    });

    it('returns empty string on empty input', () => {
      expect(extractQuizIdFromInput('')).toBe('');
    });

    it('rejects bare base URLs with no quiz ID', () => {
      expect(extractQuizIdFromInput('https://mylove.app/quiz')).toBe('');
      expect(extractQuizIdFromInput('mylove://quiz')).toBe('');
    });
  });

  describe('sanitizeForFirestore', () => {
    const { sanitizeForFirestore } = require('../src/services/quizService');

    it('removes undefined values from nested objects and arrays', () => {
      const input = {
        title: 'Test Quiz',
        options: undefined,
        questions: [
          {
            id: 'q1',
            correctAnswer: undefined,
            text: 'Hello',
          },
        ],
      };
      const cleaned = sanitizeForFirestore(input);
      expect(cleaned.options).toBeUndefined();
      expect(cleaned.questions[0].correctAnswer).toBeUndefined();
      expect(cleaned.questions[0].text).toBe('Hello');
    });
  });

  describe('extractSubmissionIdFromInput', () => {
    const { extractSubmissionIdFromInput } = require('../src/services/quizService');

    it('extracts submission ID from https:// or mylove:// deep links', () => {
      expect(
        extractSubmissionIdFromInput('https://mylove.app/quiz?submission=sub_17100000_ab12c')
      ).toBe('sub_17100000_ab12c');
      expect(
        extractSubmissionIdFromInput('mylove://quiz?submission=sub_17100000_ab12c')
      ).toBe('sub_17100000_ab12c');
    });

    it('accepts raw sub_ IDs and rejects quiz IDs', () => {
      expect(extractSubmissionIdFromInput('  sub_999_xyz  ')).toBe('sub_999_xyz');
      expect(extractSubmissionIdFromInput('qz_abc123')).toBe('');
      expect(extractSubmissionIdFromInput('https://mylove.app/quiz?id=qz_abc123')).toBe('');
    });
  });

  describe('getSubmissionScoreSummary', () => {
    const { getSubmissionScoreSummary } = require('../src/services/quizService');

    it('computes counts, weighted points (spotOn=1, cute=0.5, plotTwist=0), and percentage', () => {
      const summary = getSubmissionScoreSummary([
        { questionId: '1', questionText: 'Q1', type: 'open_text', takerAnswer: 'A', stamp: 'spot_on' },
        { questionId: '2', questionText: 'Q2', type: 'open_text', takerAnswer: 'B', stamp: 'cute' },
        { questionId: '3', questionText: 'Q3', type: 'open_text', takerAnswer: 'C', stamp: 'plot_twist' },
        { questionId: '4', questionText: 'Q4', type: 'open_text', takerAnswer: 'D', stamp: 'spot_on' },
      ]);

      expect(summary).toEqual({
        total: 4,
        spotOnCount: 2,
        cuteCount: 1,
        plotTwistCount: 1,
        points: 2.5,
        percent: 63,
      });
    });

    it('handles empty items safely', () => {
      expect(getSubmissionScoreSummary([])).toEqual({
        total: 0,
        spotOnCount: 0,
        cuteCount: 0,
        plotTwistCount: 0,
        points: 0,
        percent: 0,
      });
    });
  });
});
