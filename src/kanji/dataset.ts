import rawData from '../data/kyoiku-kanji.json';
import type { KanjiDataset, KanjiEntry, RadicalInfo } from './types';

export const KANJI_DATASET = rawData as KanjiDataset;
export const ALL_KANJI: readonly KanjiEntry[] = KANJI_DATASET.kanji;
export const ALL_RADICALS: readonly RadicalInfo[] = KANJI_DATASET.radicals;

export const KANJI_BY_CHAR: ReadonlyMap<string, KanjiEntry> = new Map(
  ALL_KANJI.map(k => [k.kanji, k])
);

export const RADICAL_BY_ID: ReadonlyMap<number, RadicalInfo> = new Map(
  ALL_RADICALS.map(r => [r.id, r])
);

export const MAX_TOTAL_STROKES = Math.max(...ALL_KANJI.map(k => k.strokes));
export const MAX_RADICAL_STROKES = Math.max(...ALL_KANJI.map(k => k.radicalStrokes));
export const MAX_REMAINING_STROKES = Math.max(...ALL_KANJI.map(k => k.remainingStrokes));

export const GRADE_COUNTS: Record<number, number> = ALL_KANJI.reduce(
  (acc, k) => {
    acc[k.grade] = (acc[k.grade] || 0) + 1;
    return acc;
  },
  {} as Record<number, number>
);

export function formatRadicalLabel(radicalId: number): string {
  const r = RADICAL_BY_ID.get(radicalId);
  if (!r) return `部首#${radicalId}`;
  const subNames = r.names.slice(0, 2).join('・');
  return `${r.displayGlyph}（${subNames}）`;
}
