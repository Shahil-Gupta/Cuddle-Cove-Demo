import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type GameScreenParams = {
  playerId?: string;
  playerName?: string;
  playerAvatarUri?: string;
};

export type NoteScreenParams = {
  currentUserId?: string;
  otherUserId?: string;
  chatId?: string;
  chatName?: string;
  isDisbanded?: boolean;
  initialMessage?: string;
};

export type OpenWhenScreenParams = {
  currentUserId?: string | null;
  otherUserId?: string | null;
};

export type RootStackParamList = {
  home?: { openNote?: boolean };
  ChatList?: { code?: string };
  note?: NoteScreenParams;
  together: undefined;
  OurTime: undefined;
  OpenWhenScreen?: OpenWhenScreenParams;
  Dashboard: undefined;
  MusicScreen: undefined;
  ToDoList: undefined;
  GameScreen: undefined;
  TicTacToe?: GameScreenParams;
  Sudoku?: GameScreenParams;
  RockPaperScissors?: GameScreenParams;
  TruthOrDare?: GameScreenParams;
  WordSearch?: GameScreenParams;
  TogetherCandy?: GameScreenParams;
  OurLittleWorld?: GameScreenParams;
  QuizInbox?: { id?: string; quizId?: string; submission?: string };
  QuizLobby: { sessionId: string; quiz: any; myUid: string; partnerUid: string };
  QuizGame: { sessionId: string; myUid: string; partnerUid: string };
  QuizResult: { sessionId: string; myUid: string; partnerUid: string };
  QuizBuilder?: { draft?: any };
  QuizSoloGame: { quiz: any };
  QuizSoloResult: { quiz: any; answers: any[] };
  QuizReviewSign: { submissionId: string };
  QuizSignedResult: { submissionId: string };
  genshin: undefined;
  loading: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

// Typed screen prop helpers
export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'home'>;
export type NoteScreenProps = NativeStackScreenProps<RootStackParamList, 'note'>;
export type TogetherScreenProps = NativeStackScreenProps<RootStackParamList, 'together'>;
export type DashboardScreenProps = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;
export type MusicScreenProps = NativeStackScreenProps<RootStackParamList, 'MusicScreen'>;
export type ToDoListScreenProps = NativeStackScreenProps<RootStackParamList, 'ToDoList'>;
export type GameScreenProps = NativeStackScreenProps<RootStackParamList, 'GameScreen'>;
export type TicTacToeProps = NativeStackScreenProps<RootStackParamList, 'TicTacToe'>;
export type SudokuProps = NativeStackScreenProps<RootStackParamList, 'Sudoku'>;
export type RockPaperScissorsProps = NativeStackScreenProps<RootStackParamList, 'RockPaperScissors'>;
export type TruthOrDareProps = NativeStackScreenProps<RootStackParamList, 'TruthOrDare'>;
export type WordSearchProps = NativeStackScreenProps<RootStackParamList, 'WordSearch'>;
export type TogetherCandyProps = NativeStackScreenProps<RootStackParamList, 'TogetherCandy'>;
export type GenshinScreenProps = NativeStackScreenProps<RootStackParamList, 'genshin'>;
export type LoadingScreenProps = NativeStackScreenProps<RootStackParamList, 'loading'>;

// Typed navigation & route prop helpers
export type HomeScreenNavigationProp = HomeScreenProps['navigation'];
export type HomeScreenRouteProp = HomeScreenProps['route'];

export type NoteScreenNavigationProp = NoteScreenProps['navigation'];
export type NoteScreenRouteProp = NoteScreenProps['route'];

export type TogetherScreenNavigationProp = TogetherScreenProps['navigation'];
export type TogetherScreenRouteProp = TogetherScreenProps['route'];

export type DashboardScreenNavigationProp = DashboardScreenProps['navigation'];
export type DashboardScreenRouteProp = DashboardScreenProps['route'];

export type MusicScreenNavigationProp = MusicScreenProps['navigation'];
export type MusicScreenRouteProp = MusicScreenProps['route'];

export type ToDoListScreenNavigationProp = ToDoListScreenProps['navigation'];
export type ToDoListScreenRouteProp = ToDoListScreenProps['route'];

export type GameScreenNavigationProp = GameScreenProps['navigation'];
export type GameScreenRouteProp = GameScreenProps['route'];

export type TicTacToeNavigationProp = TicTacToeProps['navigation'];
export type TicTacToeRouteProp = TicTacToeProps['route'];

export type SudokuNavigationProp = SudokuProps['navigation'];
export type SudokuRouteProp = SudokuProps['route'];

export type RockPaperScissorsNavigationProp = RockPaperScissorsProps['navigation'];
export type RockPaperScissorsRouteProp = RockPaperScissorsProps['route'];

export type TruthOrDareNavigationProp = TruthOrDareProps['navigation'];
export type TruthOrDareRouteProp = TruthOrDareProps['route'];

export type WordSearchNavigationProp = WordSearchProps['navigation'];
export type WordSearchRouteProp = WordSearchProps['route'];

export type TogetherCandyNavigationProp = TogetherCandyProps['navigation'];
export type TogetherCandyRouteProp = TogetherCandyProps['route'];

export type GenshinScreenNavigationProp = GenshinScreenProps['navigation'];
export type GenshinScreenRouteProp = GenshinScreenProps['route'];

export type LoadingScreenNavigationProp = LoadingScreenProps['navigation'];
export type LoadingScreenRouteProp = LoadingScreenProps['route'];
