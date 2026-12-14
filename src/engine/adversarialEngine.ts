import type { GameState, GuessHistoryEntry, QuestionHistoryEntry } from './types';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createGame<T>(allCandidates: readonly T[]): GameState<T> {
  return {
    gameId: makeId('game'),
    startedAt: Date.now(),
    endedAt: null,
    status: 'playing',
    initialCount: allCandidates.length,
    candidates: [...allCandidates],
    history: [],
    questionCount: 0,
    wrongGuessCount: 0,
    turnCount: 0,
    usedCountDisplay: false,
    wonId: null,
  };
}

export interface EvaluateQuestionParams<T> {
  questionText: string;
  shortTag: string;
  predicate: (candidate: T) => boolean;
  isCountCurrentlyVisible: boolean;
  rng?: () => number;
}

export function evaluateQuestion<T>(
  state: GameState<T>,
  params: EvaluateQuestionParams<T>
): GameState<T> {
  if (state.status !== 'playing') return state;

  const { questionText, shortTag, predicate, isCountCurrentlyVisible, rng = Math.random } = params;
  const beforeCount = state.candidates.length;
  const yesList: T[] = [];
  const noList: T[] = [];

  for (const item of state.candidates) {
    if (predicate(item)) {
      yesList.push(item);
    } else {
      noList.push(item);
    }
  }

  let answer: 'yes' | 'no';
  let nextCandidates: T[];
  let wasTie = false;

  if (yesList.length > noList.length) {
    answer = 'yes';
    nextCandidates = yesList;
  } else if (noList.length > yesList.length) {
    answer = 'no';
    nextCandidates = noList;
  } else {
    wasTie = true;
    if (rng() < 0.5) {
      answer = 'yes';
      nextCandidates = yesList;
    } else {
      answer = 'no';
      nextCandidates = noList;
    }
  }

  const entry: QuestionHistoryEntry = {
    id: makeId('q'),
    step: state.history.length + 1,
    type: 'question',
    questionText,
    shortTag: answer === 'yes' ? shortTag : `${shortTag} ではない`,
    answer,
    wasTie,
    beforeCount,
    afterCount: nextCandidates.length,
    timestamp: Date.now(),
  };

  return {
    ...state,
    candidates: nextCandidates,
    history: [...state.history, entry],
    questionCount: state.questionCount + 1,
    turnCount: state.turnCount + 1,
    usedCountDisplay: state.usedCountDisplay || isCountCurrentlyVisible,
  };
}

export interface EvaluateGuessParams<T> {
  guessedId: string;
  getId: (candidate: T) => string;
  isCountCurrentlyVisible: boolean;
}

export function evaluateGuess<T>(
  state: GameState<T>,
  params: EvaluateGuessParams<T>
): GameState<T> {
  if (state.status !== 'playing') return state;

  const { guessedId, getId, isCountCurrentlyVisible } = params;
  const beforeCount = state.candidates.length;

  // Win condition: narrowed to exactly 1 candidate AND guess matches it
  if (beforeCount === 1 && getId(state.candidates[0]) === guessedId) {
    const entry: GuessHistoryEntry = {
      id: makeId('g'),
      step: state.history.length + 1,
      type: 'guess',
      guessedId,
      questionText: `お題は「${guessedId}」ですか？`,
      shortTag: `正解「${guessedId}」`,
      outcome: 'correct',
      removedCandidate: false,
      beforeCount: 1,
      afterCount: 1,
      timestamp: Date.now(),
    };

    return {
      ...state,
      status: 'won',
      endedAt: Date.now(),
      history: [...state.history, entry],
      wonId: guessedId,
    };
  }

  // Otherwise always a miss!
  // If 2+ candidates remain, remove guessedId from candidates (logical consistency)
  let nextCandidates = state.candidates;
  let removedCandidate = false;
  if (beforeCount >= 2) {
    const filtered = state.candidates.filter(item => getId(item) !== guessedId);
    if (filtered.length < beforeCount) {
      nextCandidates = filtered;
      removedCandidate = true;
    }
  }

  const entry: GuessHistoryEntry = {
    id: makeId('g'),
    step: state.history.length + 1,
    type: 'guess',
    guessedId,
    questionText: `お題は「${guessedId}」ですか？`,
    shortTag: `「${guessedId}」ではない`,
    outcome: 'miss',
    removedCandidate,
    beforeCount,
    afterCount: nextCandidates.length,
    timestamp: Date.now(),
  };

  return {
    ...state,
    candidates: nextCandidates,
    history: [...state.history, entry],
    wrongGuessCount: state.wrongGuessCount + 1,
    turnCount: state.turnCount + 1,
    usedCountDisplay: state.usedCountDisplay || isCountCurrentlyVisible,
  };
}

export function surrenderGame<T>(state: GameState<T>): GameState<T> {
  if (state.status !== 'playing') return state;
  return {
    ...state,
    status: 'surrendered',
    endedAt: Date.now(),
  };
}
