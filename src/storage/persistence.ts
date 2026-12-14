import type { HistoryEntry } from '../engine/types';

const STORAGE_KEY = 'kanji_adversarial_akinator_v1';

export interface UserSettings {
  showCount: boolean;
  skipShowCountConfirm: boolean;
}

export interface PlayLogRecord {
  gameId: string;
  startedAt: number;
  endedAt: number;
  result: 'won' | 'surrendered';
  kanji: string | null;
  remainingCount: number;
  remainingKanji?: string[];
  turnCount: number;
  questionCount: number;
  wrongGuessCount: number;
  /** True if remaining count was shown at least once at/after the first question */
  countShownDuringPlay: boolean;
  history: HistoryEntry[];
}

export interface PersistedData {
  version: 1;
  settings: UserSettings;
  playLogs: PlayLogRecord[];
}

const DEFAULT_DATA: PersistedData = {
  version: 1,
  settings: {
    showCount: false,
    skipShowCountConfirm: false,
  },
  playLogs: [],
};

export function loadPersistedData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      version: 1,
      settings: {
        showCount: Boolean(parsed.settings?.showCount ?? false),
        skipShowCountConfirm: Boolean(parsed.settings?.skipShowCountConfirm ?? false),
      },
      playLogs: Array.isArray(parsed.playLogs) ? parsed.playLogs : [],
    };
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

export function savePersistedData(data: PersistedData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

export interface BestRecords {
  overallBest: number | null;
  hiddenBest: number | null;
  shownBest: number | null;
  totalWins: number;
  hiddenWins: number;
  totalPlays: number;
}

export function computeBestRecords(logs: readonly PlayLogRecord[]): BestRecords {
  let overallBest: number | null = null;
  let hiddenBest: number | null = null;
  let shownBest: number | null = null;
  let totalWins = 0;
  let hiddenWins = 0;

  for (const log of logs) {
    if (log.result !== 'won') continue;
    totalWins++;
    if (overallBest === null || log.turnCount < overallBest) {
      overallBest = log.turnCount;
    }
    if (!log.countShownDuringPlay) {
      hiddenWins++;
      if (hiddenBest === null || log.turnCount < hiddenBest) {
        hiddenBest = log.turnCount;
      }
    } else {
      if (shownBest === null || log.turnCount < shownBest) {
        shownBest = log.turnCount;
      }
    }
  }

  return {
    overallBest,
    hiddenBest,
    shownBest,
    totalWins,
    hiddenWins,
    totalPlays: logs.length,
  };
}

export interface DiscoveredKanjiInfo {
  kanji: string;
  clearCount: number;
  bestTurns: number;
  clearedHidden: boolean;
  latestEndedAt: number;
  logs: PlayLogRecord[];
}

export function computeDiscoveredMap(
  logs: readonly PlayLogRecord[]
): Map<string, DiscoveredKanjiInfo> {
  const map = new Map<string, DiscoveredKanjiInfo>();
  for (const log of logs) {
    if (log.result !== 'won' || !log.kanji) continue;
    const existing = map.get(log.kanji);
    if (!existing) {
      map.set(log.kanji, {
        kanji: log.kanji,
        clearCount: 1,
        bestTurns: log.turnCount,
        clearedHidden: !log.countShownDuringPlay,
        latestEndedAt: log.endedAt,
        logs: [log],
      });
    } else {
      existing.clearCount++;
      existing.bestTurns = Math.min(existing.bestTurns, log.turnCount);
      existing.clearedHidden = existing.clearedHidden || !log.countShownDuringPlay;
      existing.latestEndedAt = Math.max(existing.latestEndedAt, log.endedAt);
      existing.logs.push(log);
    }
  }
  return map;
}
