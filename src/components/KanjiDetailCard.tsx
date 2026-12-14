import { formatRadicalLabel } from '../kanji/dataset';
import type { KanjiEntry } from '../kanji/types';

interface KanjiDetailCardProps {
  entry: KanjiEntry;
  compact?: boolean;
}

export function KanjiDetailCard({ entry, compact = false }: KanjiDetailCardProps) {
  return (
    <div
      className={`rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`kanji-specimen-box shrink-0 flex items-center justify-center rounded-xl font-bold text-[var(--text-main)] ${
            compact ? 'h-14 w-14 text-3xl' : 'h-20 w-20 text-5xl'
          }`}
        >
          <span className="relative z-10">{entry.kanji}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 font-semibold text-[var(--primary-soft-text)]">
              小学{entry.grade}年生
            </span>
            <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--text-main)]">
              総画 {entry.strokes}画（部首 {entry.radicalStrokes}画 ＋ 残り {entry.remainingStrokes}画）
            </span>
          </div>

          <div className="text-xs text-[var(--text-main)]">
            <span className="font-semibold text-[var(--text-muted)]">部首：</span>
            {formatRadicalLabel(entry.radicalId)}
            <span className="ml-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[var(--text-muted)]">
              {entry.radicalPosition}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
            <div>
              <span className="font-semibold text-[var(--text-muted)]">音読み：</span>
              <span>{entry.onyomi.length > 0 ? entry.onyomi.join('、') : 'なし'}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--text-muted)]">訓読み：</span>
              <span>
                {entry.kunyomiDisplay.length > 0 ? entry.kunyomiDisplay.join('、') : 'なし'}
              </span>
            </div>
          </div>
          {entry.kunyomi.length > 0 && (
            <div className="text-[11px] text-[var(--text-muted)]">
              ※訓読みの判定対象（送り仮名除く）：{entry.kunyomi.join('、')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
