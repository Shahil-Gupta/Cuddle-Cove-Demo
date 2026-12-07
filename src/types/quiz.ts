export type QuestionType =
  | 'multiple_choice'
  | 'yes_no'
  | 'this_or_that'
  | 'open_text'
  | 'slider'
  | 'guess';

export type QuestionMode = 'match' | 'guess';

export type QuizPlayMode = 'solo' | 'coop' | 'review';

export type QuizStamp = 'spot_on' | 'cute' | 'plot_twist';

export type QuizSubmissionStatus = 'submitted' | 'signed';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  mode: QuestionMode;
  text: string;
  options?: string[];
  correctAnswer?: string; // For Guess/Solo Mode: correct answer index or value
  targetPlayer?: 'me' | 'partner'; // For Guess Mode: who the question is about
  min?: number;
  max?: number;
  step?: number;
  labels?: [string, string];
  timeLimit?: number; // Optional per-question timer in seconds
}

export interface Quiz {
  id: string;
  title: string;
  emoji: string;
  description: string;
  createdBy: string; // 'system' or uid
  createdByName?: string;
  isCustom: boolean;
  questions: QuizQuestion[];
  createdAt?: number;
  mode?: QuizPlayMode; // 'solo', 'coop', or 'review' (default 'coop' for backward compatibility)
  timerPerQuestion?: number | null; // seconds per question (null or 0 means untimed)
  expiresAt?: number; // epoch ms when the quiz expires in Firestore (7 days)
  firebaseUrl?: string; // generated shareable URL
  isDraft?: boolean; // true if saved locally in AsyncStorage
}

export interface QuizSubmissionItem {
  questionId: string;
  questionText: string;
  questionType: QuestionType;
  options?: string[];
  partnerAnswer: any;
  timeTaken?: number;
  timedOut?: boolean;
  stamp?: QuizStamp;
  creatorNote?: string;
}

export interface QuizSubmission {
  id: string;
  quizId: string;
  quizTitle: string;
  quizEmoji: string;
  creatorUid: string;
  creatorName: string;
  takerUid: string;
  takerName: string;
  status: QuizSubmissionStatus;
  items: QuizSubmissionItem[];
  finalNote?: string;
  signaturePaths?: string[];
  signatureColor?: string;
  submittedAt: number;
  signedAt?: number;
  unsealedAt?: number;
}

export type QuizSessionStatus =
  | 'waiting'
  | 'countdown'
  | 'active'
  | 'revealed'
  | 'finished'
  | 'paused';

export interface QuizSession {
  sessionId: string;
  quizId: string;
  quizTitle: string;
  quizEmoji: string;
  players: [string, string];
  playerNames: { [uid: string]: string };
  playerAvatars: { [uid: string]: string };
  currentIndex: number;
  status: QuizSessionStatus;
  questions: QuizQuestion[];
  answers: {
    [uid: string]: {
      [qIndex: number]: any;
    };
  };
  notes?: {
    [qIndex: number]: {
      [uid: string]: string;
    };
  };
  readyPlayers: {
    [uid: string]: boolean;
  };
  revealed: boolean;
  scores: {
    [uid: string]: number;
  };
  startedAt: number;
  finishedAt?: number;
}
