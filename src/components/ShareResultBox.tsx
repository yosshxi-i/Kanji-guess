import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Share2 } from 'lucide-react';
import type { GameState } from '../engine/types';
import type { KanjiEntry } from '../kanji/types';
import {
  buildShareText,
  buildXIntentUrl,
  generateResultImageBlob,
  generateResultImageDataUrl,
} from '../utils/shareResult';

interface ShareResultBoxProps {
  game: GameState<KanjiEntry>;
  isNewBest: boolean;
}

export function ShareResultBox({ game, isNewBest }: ShareResultBoxProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textCopied, setTextCopied] = useState(false);
  const [imageCopied, setImageCopied] = useState<'idle' | 'copied' | 'unsupported'>('idle');

  const shareText = useMemo(() => buildShareText(game, isNewBest), [game, isNewBest]);
  const xIntentUrl = useMemo(() => buildXIntentUrl(shareText), [shareText]);

  useEffect(() => {
    try {
      const url = generateResultImageDataUrl(game, isNewBest);
      setPreviewUrl(url);
    } catch {
      setPreviewUrl(null);
    }
  }, [game, isNewBest]);

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(shareText);
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2200);
    }
  }

  function handleDownloadImage() {
    if (!previewUrl) return;
    const link = document.createElement('a');
    const tag = game.status === 'won' && game.wonId ? game.wonId : '降参';
    link.download = `kanji-tantei-${tag}-${game.turnCount}手.png`;
    link.href = previewUrl;
    link.click();
  }

  async function handleCopyImage() {
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        setImageCopied('unsupported');
        setTimeout(() => setImageCopied('idle'), 2600);
        return;
      }
      const blob = await generateResultImageBlob(game, isNewBest);
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setImageCopied('copied');
      setTimeout(() => setImageCopied('idle'), 2200);
    } catch {
      setImageCopied('unsupported');
      setTimeout(() => setImageCopied('idle'), 2600);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-main)]">
          <Share2 className="h-3.5 w-3.5 text-[var(--primary)]" />
          <span>結果をシェアする</span>
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">
          X ポスト時は画像を保存／コピーして添付できます
        </span>
      </div>

      {/* Live Result Card Preview */}
      {previewUrl && (
        <div className="overflow-hidden rounded-lg border border-[var(--border-main)] bg-[var(--bg-subtle)]">
          <img src={previewUrl} alt="リザルト画像プレビュー" className="block h-auto w-full" />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <a
          href={xIntentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
        >
          <span className="font-sans text-sm leading-none">𝕏</span>
          <span>X にポスト</span>
        </a>

        <button
          type="button"
          onClick={handleCopyText}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--primary)]"
        >
          {textCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--yes-text)]" />
              <span>文面をコピーしました</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>文面をコピー（他SNS用）</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownloadImage}
          disabled={!previewUrl}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-[var(--primary-fg)] transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          <span>画像を保存（PNG）</span>
        </button>

        <button
          type="button"
          onClick={handleCopyImage}
          disabled={!previewUrl}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--primary)] disabled:opacity-40"
        >
          {imageCopied === 'copied' ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--yes-text)]" />
              <span>画像をコピーしました</span>
            </>
          ) : imageCopied === 'unsupported' ? (
            <span>非対応ブラウザ（PNG保存をご利用ください）</span>
          ) : (
            <>
              <ImageIcon className="h-3.5 w-3.5" />
              <span>画像をコピー</span>
            </>
          )}
        </button>
      </div>

      {/* Share Text Preview */}
      <pre className="whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-sans text-[11px] leading-relaxed text-[var(--text-muted)]">
        {shareText}
      </pre>
    </div>
  );
}
