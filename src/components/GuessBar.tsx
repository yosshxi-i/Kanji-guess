import { useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { KANJI_BY_CHAR } from '../kanji/dataset';

interface GuessBarProps {
  disabled: boolean;
  lastMissMessage: string | null;
  onSubmitGuess: (kanji: string) => void;
}

export function GuessBar({ disabled, lastMissMessage, onSubmitGuess }: GuessBarProps) {
  const [input, setInput] = useState('');
  const trimmed = input.trim();
  const chars = [...trimmed];
  const singleChar = chars.length === 1 ? chars[0] : '';
  const isKnownKyoiku = singleChar !== '' && KANJI_BY_CHAR.has(singleChar);

  function handleSubmit() {
    if (disabled || !isKnownKyoiku) return;
    onSubmitGuess(singleChar);
    setInput('');
  }

  return (
    <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="font-display text-xs font-bold text-[var(--text-main)]">
          お題を解答する
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          ※候補が2つ以上残っている場合は必ず「ハズレ」になり、その漢字は候補から除外（手数＋1）
        </span>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            disabled={disabled}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && isKnownKyoiku) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="教育漢字を1文字入力（例: 海）"
            className="font-kanji w-full rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm font-bold text-[var(--text-main)] focus:border-[var(--primary)] focus:bg-[var(--bg-surface)] focus:outline-none disabled:opacity-50"
          />
          {trimmed.length > 0 && (
            <div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
              {isKnownKyoiku ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--yes-text)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  教育漢字
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--miss-text)]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {chars.length > 1 ? '1文字のみ入力' : '教育漢字外'}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled || !isKnownKyoiku}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-cta-bg)] px-5 py-2.5 text-xs font-bold text-[var(--accent-cta-fg)] transition-colors hover:bg-[var(--accent-cta-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>この漢字で解答</span>
        </button>
      </div>

      {lastMissMessage && (
        <div
          className="rounded-lg border px-3 py-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--no-bg)',
            borderColor: 'var(--no-border)',
            color: 'var(--no-text)',
          }}
        >
          {lastMissMessage}
        </div>
      )}
    </div>
  );
}
