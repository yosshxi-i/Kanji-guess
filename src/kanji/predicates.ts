import { RADICAL_BY_ID } from './dataset';
import { normalizeReading } from './normalize';
import type { KanjiEntry, KanjiQuestion } from './types';

export interface BuiltQuestion {
  predicate: (entry: KanjiEntry) => boolean;
  questionText: string;
  shortTag: string;
}

function formatNumberRanges(nums: number[]): string {
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  if (sorted.length <= 4) return sorted.join(', ');
  // Condense consecutive runs of length >= 3
  const parts: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) {
      j++;
    }
    if (j - i >= 2) {
      parts.push(`${sorted[i]}〜${sorted[j]}`);
    } else if (j === i + 1) {
      parts.push(`${sorted[i]}, ${sorted[j]}`);
    } else {
      parts.push(`${sorted[i]}`);
    }
    i = j + 1;
  }
  return parts.join(', ');
}

export function buildKanjiQuestion(q: KanjiQuestion): BuiltQuestion {
  switch (q.kind) {
    case 'stroke': {
      const valSet = new Set(q.values);
      const label =
        q.target === 'total'
          ? '総画数'
          : q.target === 'radical'
            ? '部首の画数'
            : '部首を除いた画数';
      const formatted = formatNumberRanges(q.values);
      const suffix = q.values.length > 1 ? 'のいずれかですか？' : 'ですか？';

      return {
        predicate: (k) => {
          const n =
            q.target === 'total'
              ? k.strokes
              : q.target === 'radical'
                ? k.radicalStrokes
                : k.remainingStrokes;
          return valSet.has(n);
        },
        questionText: `${label}は ${formatted}画 ${suffix}`,
        shortTag: `${label}: ${formatted}画`,
      };
    }

    case 'radical_position': {
      const valSet = new Set(q.values);
      const list = q.values.map(v => `「${v}」`).join('・');
      const suffix = q.values.length > 1 ? 'のいずれかですか？' : 'ですか？';
      return {
        predicate: (k) => valSet.has(k.radicalPosition),
        questionText: `部首の構成は ${list} ${suffix}`,
        shortTag: `構成: ${q.values.join('/')}`,
      };
    }

    case 'radical_id': {
      const valSet = new Set(q.values);
      const labels = q.values.map(id => {
        const r = RADICAL_BY_ID.get(id);
        return r ? `${r.displayGlyph}(${r.primaryName})` : `#${id}`;
      });
      const shortLabels =
        labels.length <= 3
          ? labels.join(', ')
          : `${labels.slice(0, 3).join(', ')} ほか${labels.length - 3}件`;
      const suffix = q.values.length > 1 ? 'のいずれかですか？' : 'ですか？';
      return {
        predicate: (k) => valSet.has(k.radicalId),
        questionText: `部首は ${labels.join('・')} ${suffix}`,
        shortTag: `部首: ${shortLabels}`,
      };
    }

    case 'reading': {
      const normalized = [...new Set(q.values.map(normalizeReading).filter(Boolean))];
      const scopeLabel =
        q.scope === 'on'
          ? '音読み'
          : q.scope === 'kun'
            ? '訓読み（送り仮名除く）'
            : '読み（音・訓）';
      const valsLabel = normalized.map(v => `「${v}」`).join('・');
      const matchLabel =
        q.matchMode === 'contains'
          ? normalized.length > 1
            ? 'のいずれかを含みますか？'
            : 'を含みますか？'
          : normalized.length > 1
            ? 'のいずれかと一致しますか？'
            : 'と一致しますか？';

      const shortOp = q.matchMode === 'contains' ? '含む' : '一致';

      return {
        predicate: (k) => {
          const pool =
            q.scope === 'on'
              ? k.onyomiHira
              : q.scope === 'kun'
                ? k.kunyomi
                : [...k.onyomiHira, ...k.kunyomi];
          if (pool.length === 0) return false;
          return normalized.some(token =>
            pool.some(r => (q.matchMode === 'contains' ? r.includes(token) : r === token))
          );
        },
        questionText: `${scopeLabel}に ${valsLabel} ${matchLabel}`,
        shortTag: `${q.scope === 'on' ? '音' : q.scope === 'kun' ? '訓' : '音訓'}(${shortOp}): ${normalized.join('/')}`,
      };
    }

    case 'grade': {
      const valSet = new Set(q.values);
      const sorted = [...valSet].sort((a, b) => a - b);
      const formatted = sorted.join(', ');
      const suffix = sorted.length > 1 ? 'のいずれかですか？' : 'ですか？';
      return {
        predicate: (k) => valSet.has(k.grade),
        questionText: `習う学年は ${formatted}年生 ${suffix}`,
        shortTag: `学年: ${formatted}年`,
      };
    }
  }
}
