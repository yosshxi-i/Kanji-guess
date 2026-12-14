import { useMemo, useState } from 'react';
import { BookMarked, CheckCircle2, EyeOff, Flag, RotateCcw, Search, Sparkles } from 'lucide-react';
import type { GameState } from '../engine/types';
import type { KanjiEntry } from '../kanji/types';
import { KanjiDetailCard } from './KanjiDetailCard';
import { ShareResultBox } from './ShareResultBox';

interface ResultPanelProps {
  game: GameState<KanjiEntry>;
  isNewBest: boolean;
  onNewGame: () => void;
  onOpenArchive: () => void;
}

export function ResultPanel({
  game,
  isNewBest,
  onNewGame,
  onOpenArchive,
}: ResultPanelProps) {
  const [selectedKanji, setSelectedKanji] = useState<KanjiEntry | null>(
    game.candidates[0] ?? null
  );
  const [gradeFilter, setGradeFilter] = useState<number | 'all'>('all');
  const [searchText, setSearchText] = useState('');

  const filteredRemaining = useMemo(() => {
    const q = searchText.trim();
    return game.candidates.filter(k => {
      if (gradeFilter !== 'all' && k.grade !== gradeFilter) return false;
      if (!q) return true;
      return (
        k.kanji.includes(q) ||
        k.onyomi.some(r => r.includes(q)) ||
        k.onyomiHira.some(r => r.includes(q)) ||
        k.kunyomi.some(r => r.includes(q)) ||
        k.kunyomiDisplay.some(r => r.includes(q))
      );
    });
  }, [game.candidates, gradeFilter, searchText]);

  if (game.status === 'won') {
    const wonEntry = game.candidates[0];
    return (
      <div className="space-y-4">
        <div
          className="rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--yes-bg)',
            borderColor: 'var(--yes-border)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6" style={{ color: 'var(--yes-text)' }} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    className="font-display text-lg font-extrabold"
                    style={{ color: 'var(--yes-text)' }}
                  >
                    クリア！お題を当てました！
                  </h2>
                  {isNewBest && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-gold)] px-2.5 py-0.5 text-xs font-extrabold text-[#1f1c18]">
                      <Sparkles className="h-3 w-3" />
                      NEW BEST
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-main)]">
                  記録：<strong className="font-mono text-sm">{game.turnCount}手</strong>
                  （質問 {game.questionCount}回・誤答 {game.wrongGuessCount}回）
                </p>
              </div>
            </div>

            <span
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold"
              style={
                game.usedCountDisplay
                  ? {
                      backgroundColor: 'var(--miss-bg)',
                      color: 'var(--miss-text)',
                    }
                  : {
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                    }
              }
            >
              {!game.usedCountDisplay && <EyeOff className="h-3.5 w-3.5" />}
              {game.usedCountDisplay ? '残り候補数：表示あり' : '残り候補数：非表示でクリア！'}
            </span>
          </div>

          {wonEntry && (
            <div className="mt-4">
              <KanjiDetailCard entry={wonEntry} />
            </div>
          )}

          <p className="mt-3 text-xs text-[var(--text-muted)]">
            ※ 右側の履歴パネルで、各手ごとの残り候補数の推移を確認できます。
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onNewGame}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-xs font-bold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>もう一度遊ぶ</span>
            </button>
            <button
              type="button"
              onClick={onOpenArchive}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--primary)]"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>お題図鑑・プレイ履歴を見る</span>
            </button>
          </div>
        </div>

        {/* Share Box */}
        <ShareResultBox game={game} isNewBest={isNewBest} />
      </div>
    );
  }

  // Surrendered view
  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-5"
        style={{
          backgroundColor: 'var(--no-bg)',
          borderColor: 'var(--no-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Flag className="h-5 w-5" style={{ color: 'var(--no-text)' }} />
            <div>
              <h2
                className="font-display text-base font-extrabold"
                style={{ color: 'var(--no-text)' }}
              >
                降参しました（残り候補 {game.candidates.length.toLocaleString()}字）
              </h2>
              <p className="text-xs text-[var(--text-main)]">
                ここまでの手数：{game.turnCount}手（質問 {game.questionCount}回・誤答{' '}
                {game.wrongGuessCount}回） ・{' '}
                {game.usedCountDisplay ? '候補数表示あり' : '候補数非表示'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNewGame}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>新しいゲームを始める</span>
          </button>
        </div>
      </div>

      {/* Remaining Candidates Explorer */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-main)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold text-[var(--text-main)]">
            残っていた候補漢字（タップで詳細を表示）
          </h3>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {filteredRemaining.length} / {game.candidates.length}字
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[160px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
            <input
              type="text"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="漢字・読みで絞り込み..."
              className="w-full rounded-lg border border-[var(--border-main)] bg-[var(--bg-subtle)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-main)] focus:border-[var(--primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setGradeFilter('all')}
              className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold ${
                gradeFilter === 'all'
                  ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              すべて
            </button>
            {[1, 2, 3, 4, 5, 6].map(g => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold ${
                  gradeFilter === g
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {g}年
              </button>
            ))}
          </div>
        </div>

        <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
          {filteredRemaining.map(k => {
            const active = selectedKanji?.kanji === k.kanji;
            return (
              <button
                key={k.kanji}
                type="button"
                onClick={() => setSelectedKanji(k)}
                className={`font-kanji flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-lg font-bold transition-all ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs'
                    : 'border border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--primary)]'
                }`}
              >
                {k.kanji}
              </button>
            );
          })}
          {filteredRemaining.length === 0 && (
            <p className="w-full py-4 text-center text-xs text-[var(--text-faint)]">
              条件に一致する候補がありません
            </p>
          )}
        </div>

        {selectedKanji && <KanjiDetailCard entry={selectedKanji} compact />}
      </div>

      {/* Share Box */}
      <ShareResultBox game={game} isNewBest={false} />
    </div>
  );
}
