export type RadicalPosition =
  | 'へん'
  | 'つくり'
  | 'かんむり'
  | 'あし'
  | 'たれ'
  | 'にょう'
  | 'かまえ'
  | '独体・その他';

export const RADICAL_POSITIONS: { id: RadicalPosition; label: string; description: string }[] = [
  { id: 'へん', label: 'へん', description: '左側に配置（氵・木・亻 など）' },
  { id: 'つくり', label: 'つくり', description: '右側に配置（刂・頁・力 など）' },
  { id: 'かんむり', label: 'かんむり', description: '上側に配置（艹・宀・竹 など）' },
  { id: 'あし', label: 'あし', description: '下側に配置（心・灬・貝 など）' },
  { id: 'たれ', label: 'たれ', description: '上から左に垂れる（广・尸・厂 など）' },
  { id: 'にょう', label: 'にょう', description: '左から下に囲む（辶・廴 など）' },
  { id: 'かまえ', label: 'かまえ', description: '外側を囲む（囗・門・冂 など）' },
  { id: '独体・その他', label: '独体・その他', description: '漢字そのものが部首・特殊な配置' },
];

export interface RadicalInfo {
  id: number;
  baseChar: string;
  displayGlyph: string;
  primaryName: string;
  names: string[];
  baseStrokes: number;
  /** All possible stroke counts for this radical (base + deformed variants) */
  strokeCounts: number[];
  count: number;
}

export interface KanjiEntry {
  kanji: string;
  grade: number;
  strokes: number;
  radicalId: number;
  radicalStrokes: number;
  remainingStrokes: number;
  radicalPosition: RadicalPosition;
  onyomi: string[];
  onyomiHira: string[];
  /** Kun-yomi stems (okurigana removed) used for matching */
  kunyomi: string[];
  /** Full kun-yomi with okurigana in parentheses for display */
  kunyomiDisplay: string[];
}

export interface KanjiDataset {
  version: string;
  totalCount: number;
  radicals: RadicalInfo[];
  kanji: KanjiEntry[];
}

export type StrokeTarget = 'total' | 'radical' | 'remaining';
export type ReadingScope = 'both' | 'on' | 'kun';
export type ReadingMatchMode = 'contains' | 'exact';

export type KanjiQuestion =
  | {
      kind: 'stroke';
      target: StrokeTarget;
      values: number[];
    }
  | {
      kind: 'radical_position';
      values: RadicalPosition[];
    }
  | {
      kind: 'radical_id';
      values: number[];
    }
  | {
      kind: 'reading';
      scope: ReadingScope;
      matchMode: ReadingMatchMode;
      values: string[];
    }
  | {
      kind: 'grade';
      values: number[];
    };
