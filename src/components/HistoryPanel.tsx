import { useState } from 'react';
import { ArrowDownUp, History } from 'lucide-react';
import type { GameStatus, HistoryEntry } from '../engine/types';

interface HistoryPanelProps {
  history: readonly HistoryEntry[];
  questionCount: number;
  wrongGuessCount: number;
  turnCount: number;
  status: GameStatus;
  showCount: boolean;
}

export function HistoryPanel({
  history,
  questionCount,
  wrongGuessCount,
  turnCount,
  status,
  showCount,
}: HistoryPanelProps) {
  const [newestFirst, setNewestFirst] = useState(true);
  const revealCount = showCount || status !== 'playing';
  const displayed = newestFirst ? [...history].reverse() : history;

  return (
    <div className="flex h-full flex-col bg-[var(--bg-history)] p-5">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[var(--text-muted)]" />
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            質問・解答の履歴
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {turnCount}手（質問{questionCount}・誤答{wrongGuessCount}）
          </span>
          {history.length > 1 && (
            <button
              type="button"
              onClick={() => setNewestFirst(v => !v)}
              className="flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-main)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-main)] hover:border-[var(--primary)]"
              title="表示順を切り替え"
            >
              <ArrowDownUp className="h-3 w-3" />
              <span>{newestFirst ? '新しい順' : '古い順'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmed Constraints Strip */}
      {history.length > 0 && (
        <div className="mb-3 space-y-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] p-3">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">
            確定している条件（{history.length}件）
          </div>
          <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
            {history.map(item => {
              const isPositive =
                (item.type === 'question' && item.answer === 'yes') ||
                (item.type === 'guess' && item.outcome === 'correct');
              return (
                <span
                  key={item.id}
                  className="rounded-md border px-2 py-0.5 text-[11px] font-medium"
                  style={
                    isPositive
                      ? {
                          backgroundColor: 'var(--yes-bg)',
                          borderColor: 'var(--yes-border)',
                          color: 'var(--yes-text)',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-main)',
                          color: 'var(--text-main)',
                        }
                  }
                >
                  {item.shortTag}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* History List */}
      {history.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-main)] p-8 text-center">
          <p className="font-display text-sm font-semibold text-[var(--text-main)]">
            まだ質問がありません
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            左のパネルから「画数・部首・読み・学年」の質問を送信して、
            <br />
            1,026字の教育漢字を1択に絞り込んでください。
          </p>
        </div>
      ) : (
        <div className="flex-1 space-y-2 overflow-y-auto pr-1 lg:max-h-[540px]">
          {displayed.map(item => {
            const badgeStyle =
              item.type === 'question'
                ? item.answer === 'yes'
                  ? {
                      backgroundColor: 'var(--yes-bg)',
                      borderColor: 'var(--yes-border)',
                      color: 'var(--yes-text)',
                    }
                  : {
                      backgroundColor: 'var(--no-bg)',
                      borderColor: 'var(--no-border)',
                      color: 'var(--no-text)',
                    }
                : item.outcome === 'correct'
                  ? {
                      backgroundColor: 'var(--primary)',
                      borderColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                    }
                  : {
                      backgroundColor: 'var(--miss-bg)',
                      borderColor: 'var(--miss-border)',
                      color: 'var(--miss-text)',
                    };

            const badgeLabel =
              item.type === 'question'
                ? item.answer === 'yes'
                  ? 'はい'
                  : 'いいえ'
                : item.outcome === 'correct'
                  ? '正解！'
                  : 'ハズレ';

            return (
              <div
                key={item.id}
                className="space-y-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] p-3 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-[var(--text-faint)]">
                      #{item.step}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {item.type === 'question' ? '質問' : '解答'}
                    </span>
                    {revealCount && item.type === 'question' && item.wasTie && (
                      <span className="rounded bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary-soft-text)]">
                        同数ランダム
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {revealCount ? (
                      <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {item.beforeCount.toLocaleString()} → {item.afterCount.toLocaleString()}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-[var(--text-faint)]">
                        候補非表示
                      </span>
                    )}
                    <span
                      className="rounded-md border px-2 py-0.5 text-xs font-bold"
                      style={badgeStyle}
                    >
                      {badgeLabel}
                    </span>
                  </div>
                </div>

                <div className="text-xs leading-relaxed text-[var(--text-main)]">
                  {item.questionText}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
