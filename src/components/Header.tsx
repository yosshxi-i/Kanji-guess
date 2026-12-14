import {
  BookMarked,
  Eye,
  EyeOff,
  Flag,
  HelpCircle,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type { GameStatus } from '../engine/types';
import type { BestRecords } from '../storage/persistence';

interface HeaderProps {
  status: GameStatus;
  remainingCount: number;
  initialCount: number;
  turnCount: number;
  showCount: boolean;
  usedCountDisplay: boolean;
  bestRecords: BestRecords;
  discoveredCount: number;
  onToggleCount: () => void;
  onOpenRules: () => void;
  onOpenArchive: () => void;
  onRequestSurrender: () => void;
  onNewGame: () => void;
}

export function Header({
  status,
  remainingCount,
  initialCount,
  turnCount,
  showCount,
  usedCountDisplay,
  bestRecords,
  discoveredCount,
  onToggleCount,
  onOpenRules,
  onOpenArchive,
  onRequestSurrender,
  onNewGame,
}: HeaderProps) {
  const isFinished = status !== 'playing';
  const revealCount = showCount || isFinished;
  const narrowedPct = Math.max(
    2,
    Math.min(100, Math.round((1 - remainingCount / initialCount) * 100))
  );

  return (
    <header className="themed-header text-[var(--text-header)]">
      <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="font-kanji flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-white/60 bg-white/10 text-xl font-bold text-white select-none">
              漢
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base font-bold tracking-wide text-[var(--text-header)]">
                  漢字の名探偵
                </h1>
                <span className="hidden rounded bg-white/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-gold)] sm:inline">
                  教育漢字 1,026字
                </span>
              </div>
              <p className="text-xs text-[var(--text-header-muted)]">
                返す答えはいつも多数派。質問で1字に絞り込め。
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Best Record */}
            <div
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[var(--bg-header-chip)] px-3 py-1.5 text-xs"
              title="最短クリア手数（質問数＋ハズレ解答数）"
            >
              <Trophy className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span className="text-[var(--text-header-muted)]">最短</span>
              <span className="font-mono font-bold tabular-nums text-white">
                {bestRecords.overallBest !== null ? `${bestRecords.overallBest}手` : '—'}
              </span>
              {bestRecords.hiddenBest !== null && (
                <span className="ml-0.5 rounded bg-[var(--accent-gold)]/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-gold)]">
                  非表示 {bestRecords.hiddenBest}手
                </span>
              )}
            </div>

            {/* Remaining Count Toggle */}
            <button
              type="button"
              onClick={onToggleCount}
              disabled={isFinished}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-[var(--bg-header-chip)] px-3 py-1.5 text-xs text-white transition-colors hover:bg-[var(--bg-header-chip-hover)] disabled:cursor-default"
              title="残り候補数の表示／非表示を切り替え"
            >
              {revealCount ? (
                <Eye className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-[var(--text-header-muted)]" />
              )}
              <span className="text-[var(--text-header-muted)]">残り候補</span>
              <span className="font-mono font-bold tabular-nums">
                {revealCount
                  ? `${remainingCount.toLocaleString()} / ${initialCount.toLocaleString()}`
                  : `??? / ${initialCount.toLocaleString()}`}
              </span>
              {!isFinished && turnCount > 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    usedCountDisplay
                      ? 'bg-amber-300/25 text-amber-200'
                      : 'bg-emerald-300/25 text-emerald-200'
                  }`}
                >
                  {usedCountDisplay ? '表示あり' : '非表示中'}
                </span>
              )}
            </button>

            {/* Archive / Zukan */}
            <button
              type="button"
              onClick={onOpenArchive}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-[var(--bg-header-chip)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--bg-header-chip-hover)]"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>お題図鑑・履歴</span>
              <span className="font-mono text-[11px] text-[var(--text-header-muted)]">
                {discoveredCount}/{initialCount}
              </span>
            </button>

            {/* Rules */}
            <button
              type="button"
              onClick={onOpenRules}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-[var(--bg-header-chip)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--bg-header-chip-hover)]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>ルール</span>
            </button>

            {/* Surrender */}
            {status === 'playing' && (
              <button
                type="button"
                onClick={onRequestSurrender}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/35"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>降参</span>
              </button>
            )}

            {/* New Game */}
            <button
              type="button"
              onClick={onNewGame}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-gold)] px-3 py-1.5 text-xs font-bold text-[#1f1f1c] transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>新規ゲーム</span>
            </button>
          </div>
        </div>
      </div>

      {/* Narrowing Progress Bar (hidden when candidate count is masked) */}
      <div
        className={`h-1 w-full bg-black/25 transition-opacity duration-200 ${
          revealCount ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="h-full bg-[var(--accent-gold)] transition-all duration-300"
          style={{ width: `${narrowedPct}%` }}
        />
      </div>
    </header>
  );
}
