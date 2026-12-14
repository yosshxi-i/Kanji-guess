export type GameStatus = 'playing' | 'won' | 'surrendered';

export type QuestionAnswer = 'yes' | 'no';
export type GuessOutcome = 'correct' | 'miss';

export interface QuestionHistoryEntry {
  id: string;
  step: number; // Sequential display index (1, 2, 3...)
  type: 'question';
  questionText: string;
  shortTag: string;
  answer: QuestionAnswer;
  wasTie: boolean;
  beforeCount: number;
  afterCount: number;
  timestamp: number;
}

export interface GuessHistoryEntry {
  id: string;
  step: number;
  type: 'guess';
  guessedId: string;
  questionText: string;
  shortTag: string;
  outcome: GuessOutcome;
  removedCandidate: boolean;
  beforeCount: number;
  afterCount: number;
  timestamp: number;
}

export type HistoryEntry = QuestionHistoryEntry | GuessHistoryEntry;

export interface GameState<T> {
  gameId: string;
  startedAt: number;
  endedAt: number | null;
  status: GameStatus;
  initialCount: number;
  candidates: T[];
  history: HistoryEntry[];
  /** Number of questions asked */
  questionCount: number;
  /** Number of wrong guesses */
  wrongGuessCount: number;
  /** Total turns used for scoring (= questionCount + wrongGuessCount) */
  turnCount: number;
  /** True if remaining candidate count was ever visible at/after the first question */
  usedCountDisplay: boolean;
  /** Final answered item ID if won */
  wonId: string | null;
}
