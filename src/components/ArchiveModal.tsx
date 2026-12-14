import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  History,
  X,
} from 'lucide-react';
import { ALL_KANJI, KANJI_BY_CHAR } from '../kanji/dataset';
import {
  computeBestRecords,
  computeDiscoveredMap,
  type PlayLogRecord,
} from '../storage/persistence';
import { KanjiDetailCard } from './KanjiDetailCard';

interface ArchiveModalProps {
  open: boolean;
  playLogs: readonly PlayLogRecord[];
  onClose: () => void;
}

type ArchiveTab = 'logs' | 'zukan';
type LogFilter = 'all' | 'won' | 'hidden_won' | 'surrendered';

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ArchiveModal({ open, playLogs, onClose }: ArchiveModalProps) {
  const [tab, setTab] = useState<ArchiveTab>('logs');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [selectedLog, setSelectedLog] = useState<PlayLogRecord | null>(null);
  const [zukanGrade, setZukanGrade] = useState<number | 'all'>('all');
  const [onlyDiscovered, setOnlyDiscovered] = useState(false);
  const [selectedZukanKanji, setSelectedZukanKanji] = useState<string | null>(null);

  const bestRecords = useMemo(() => computeBestRecords(playLogs), [playLogs]);
  const discoveredMap = useMemo(() => computeDiscoveredMap(playLogs), [playLogs]);

  const filteredLogs = useMemo(() => {
    return playLogs.filter(log => {
      if (logFilter === 'won') return log.result === 'won';
      if (logFilter === 'hidden_won') return log.result === 'won' && !log.countShownDuringPlay;
      if (logFilter === 'surrendered') return log.result === 'surrendered';
      return true;
    });
  }, [playLogs, logFilter]);

  const zukanKanjiList = useMemo(() => {
    return ALL_KANJI.filter(k => {
      if (zukanGrade !== 'all' && k.grade !== zukanGrade) return false;
      if (onlyDiscovered && !discoveredMap.has(k.kanji)) return false;
      return true;
    });
  }, [zukanGrade, onlyDiscovered, discoveredMap]);

  if (!open) return null;

  const selectedZukanEntry = selectedZukanKanji ? KANJI_BY_CHAR.get(selectedZukanKanji) : null;
  const selectedZukanInfo = selectedZukanKanji ? discoveredMap.get(selectedZukanKanji) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {selectedLog ? (
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>一覧に戻る</span>
              </button>
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-soft-text)]">
                <BookMarked className="h-4 w-4" />
              </div>
            )}
            <div>
              <h2 className="font-display text-base font-bold">
                {selectedLog ? 'プレイログ詳細' : 'お題図鑑 & プレイ履歴'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {selectedLog
                  ? `${formatDateTime(selectedLog.endedAt)} ・ ${selectedLog.turnCount}手`
                  : 'これまでの最高記録・たどり着いた漢字・過去のプレイログを確認できます'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedLog(null);
              onClose();
            }}
            className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {selectedLog ? (
            /* ========== PLAY LOG DETAIL VIEW ========== */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3.5">
                <div className="flex items-center gap-2.5">
                  {selectedLog.result === 'won' ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--yes-bg)',
                        color: 'var(--yes-text)',
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      クリア
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--no-bg)',
                        color: 'var(--no-text)',
                      }}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      降参（残り {selectedLog.remainingCount}字）
                    </span>
                  )}

                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={
                      selectedLog.countShownDuringPlay
                        ? {
                            backgroundColor: 'var(--miss-bg)',
                            color: 'var(--miss-text)',
                          }
                        : {
                            backgroundColor: 'var(--primary-soft)',
                            color: 'var(--primary-soft-text)',
                          }
                    }
                  >
                    {selectedLog.countShownDuringPlay ? (
                      <>
                        <Eye className="h-3 w-3" />
                        候補数表示あり
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" />
                        候補数非表示
                      </>
                    )}
                  </span>
                </div>

                <div className="font-mono text-xs font-semibold text-[var(--text-main)]">
                  {selectedLog.turnCount}手（質問{selectedLog.questionCount}・誤答
                  {selectedLog.wrongGuessCount}）
                </div>
              </div>

              {selectedLog.result === 'won' &&
                selectedLog.kanji &&
                KANJI_BY_CHAR.has(selectedLog.kanji) && (
                  <KanjiDetailCard entry={KANJI_BY_CHAR.get(selectedLog.kanji)!} compact />
                )}

              {selectedLog.result === 'surrendered' &&
                selectedLog.remainingKanji &&
                selectedLog.remainingKanji.length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3">
                    <div className="text-xs font-bold text-[var(--text-muted)]">
                      降参時に残っていた候補（{selectedLog.remainingCount}字
                      {selectedLog.remainingCount > selectedLog.remainingKanji.length
                        ? `のうち先頭${selectedLog.remainingKanji.length}字`
                        : ''}
                      ）
                    </div>
                    <div className="font-kanji flex max-h-24 flex-wrap gap-1 overflow-y-auto text-base">
                      {selectedLog.remainingKanji.map(ch => (
                        <span
                          key={ch}
                          className="rounded border border-[var(--border-main)] bg-[var(--bg-surface)] px-2 py-0.5"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <div className="space-y-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  全手順ログ（{selectedLog.history.length}ステップ）
                </h3>
                <div className="space-y-2">
                  {selectedLog.history.map(item => {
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
                        className="rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-semibold text-[var(--text-faint)]">
                              #{item.step}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {item.type === 'question' ? '質問' : '解答'}
                            </span>
                            {item.type === 'question' && item.wasTie && (
                              <span className="rounded bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary-soft-text)]">
                                同数ランダム
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                              {item.beforeCount.toLocaleString()} →{' '}
                              {item.afterCount.toLocaleString()}
                            </span>
                            <span
                              className="rounded-md border px-2 py-0.5 text-xs font-bold"
                              style={badgeStyle}
                            >
                              {badgeLabel}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-[var(--text-main)]">
                          {item.questionText}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* ========== OVERVIEW: STATS + TABS ========== */
            <>
              {/* Stats Summary Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">総合最短手数</div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold">
                    {bestRecords.overallBest !== null ? `${bestRecords.overallBest}手` : '—'}
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">理論下限 11手</div>
                </div>

                <div className="rounded-xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-3">
                  <div className="text-[11px] font-medium text-[var(--primary-soft-text)]">
                    候補非表示 最短
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold text-[var(--primary-soft-text)]">
                    {bestRecords.hiddenBest !== null ? `${bestRecords.hiddenBest}手` : '—'}
                  </div>
                  <div className="text-[11px] text-[var(--primary-soft-text)] opacity-80">
                    非表示クリア {bestRecords.hiddenWins}回
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">発見した漢字</div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold">
                    {discoveredMap.size}
                    <span className="text-xs font-normal text-[var(--text-faint)]"> / 1,026</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    達成率 {((discoveredMap.size / 1026) * 100).toFixed(2)}%
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    クリア / 総プレイ
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold">
                    {bestRecords.totalWins}
                    <span className="text-xs font-normal text-[var(--text-faint)]">
                      {' '}
                      / {bestRecords.totalPlays}回
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    表示あり最短 {bestRecords.shownBest !== null ? `${bestRecords.shownBest}手` : '—'}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setTab('logs')}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                    tab === 'logs'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>プレイ履歴・ログ ({playLogs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('zukan')}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                    tab === 'zukan'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  <span>お題図鑑 ({discoveredMap.size}/1,026)</span>
                </button>
              </div>

              {tab === 'logs' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'すべて' },
                        { id: 'won', label: 'クリアのみ' },
                        { id: 'hidden_won', label: '候補非表示クリア' },
                        { id: 'surrendered', label: '降参' },
                      ] as { id: LogFilter; label: string }[]
                    ).map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setLogFilter(f.id)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          logFilter === f.id
                            ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {filteredLogs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-main)] py-10 text-center text-xs text-[var(--text-faint)]">
                      該当するプレイ履歴がまだありません
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-main)]">
                      {filteredLogs.map(log => {
                        const entry = log.kanji ? KANJI_BY_CHAR.get(log.kanji) : null;
                        return (
                          <button
                            key={log.gameId}
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 bg-[var(--bg-surface)] p-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className="font-kanji flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xl font-bold"
                                style={
                                  log.result === 'won'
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
                                }
                              >
                                {log.result === 'won' ? log.kanji : '降'}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                                  {log.result === 'won' && entry ? (
                                    <span>
                                      小{entry.grade}・{entry.strokes}画・{entry.radicalPosition}
                                    </span>
                                  ) : (
                                    <span>降参（残り候補 {log.remainingCount}字）</span>
                                  )}
                                  <span
                                    className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                                    style={
                                      log.countShownDuringPlay
                                        ? {
                                            backgroundColor: 'var(--miss-bg)',
                                            color: 'var(--miss-text)',
                                          }
                                        : {
                                            backgroundColor: 'var(--primary-soft)',
                                            color: 'var(--primary-soft-text)',
                                          }
                                    }
                                  >
                                    {log.countShownDuringPlay ? '候補表示あり' : '候補非表示'}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                                  {formatDateTime(log.endedAt)} ・ 質問{log.questionCount}・誤答
                                  {log.wrongGuessCount}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="rounded-full border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs font-bold">
                                {log.turnCount}手
                              </span>
                              <ChevronRight className="h-4 w-4 text-[var(--text-faint)]" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* ========== ZUKAN TAB ========== */
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setZukanGrade('all')}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${
                          zukanGrade === 'all'
                            ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        全学年
                      </button>
                      {[1, 2, 3, 4, 5, 6].map(g => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setZukanGrade(g)}
                          className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${
                            zukanGrade === g
                              ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                          }`}
                        >
                          {g}年
                        </button>
                      ))}
                    </div>

                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <input
                        type="checkbox"
                        checked={onlyDiscovered}
                        onChange={e => setOnlyDiscovered(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[var(--primary)]"
                      />
                      <span>発見済みのみ表示</span>
                    </label>
                  </div>

                  {selectedZukanEntry && selectedZukanInfo && (
                    <div className="space-y-2 rounded-xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-3">
                      <KanjiDetailCard entry={selectedZukanEntry} compact />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--primary-soft-text)]">
                          クリア回数：{selectedZukanInfo.clearCount}回（最短{' '}
                          {selectedZukanInfo.bestTurns}手）
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedZukanInfo.logs.slice(0, 5).map(log => (
                            <button
                              key={log.gameId}
                              type="button"
                              onClick={() => setSelectedLog(log)}
                              className="cursor-pointer rounded-lg border border-[var(--primary-soft-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--primary-soft-text)] hover:opacity-85"
                            >
                              {formatDateTime(log.endedAt)} ({log.turnCount}手) のログを見る →
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid max-h-72 grid-cols-8 gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 sm:grid-cols-12">
                    {zukanKanjiList.map(k => {
                      const info = discoveredMap.get(k.kanji);
                      const isSelected = selectedZukanKanji === k.kanji;
                      return (
                        <button
                          key={k.kanji}
                          type="button"
                          disabled={!info}
                          onClick={() => setSelectedZukanKanji(k.kanji)}
                          className={`font-kanji relative flex h-10 items-center justify-center rounded-lg border text-base font-bold transition-all ${
                            info
                              ? isSelected
                                ? 'cursor-pointer border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs'
                                : 'cursor-pointer hover:opacity-85'
                              : 'cursor-default border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 text-[var(--border-main)]'
                          }`}
                          style={
                            info && !isSelected
                              ? info.clearedHidden
                                ? {
                                    backgroundColor: 'var(--primary-soft)',
                                    borderColor: 'var(--primary-soft-border)',
                                    color: 'var(--primary-soft-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--yes-bg)',
                                    borderColor: 'var(--yes-border)',
                                    color: 'var(--yes-text)',
                                  }
                              : undefined
                          }
                          title={
                            info
                              ? `${k.kanji}（クリア${info.clearCount}回・最短${info.bestTurns}手）`
                              : `小${k.grade}・未発見`
                          }
                        >
                          {info ? k.kanji : '・'}
                        </button>
                      );
                    })}
                    {zukanKanjiList.length === 0 && (
                      <p className="col-span-full py-6 text-center text-xs text-[var(--text-faint)]">
                        まだ発見した漢字がありません
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
