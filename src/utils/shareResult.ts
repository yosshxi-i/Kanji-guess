import type { GameState } from '../engine/types';
import { formatRadicalLabel } from '../kanji/dataset';
import type { KanjiEntry } from '../kanji/types';

export const GAME_TITLE = '漢字の名探偵';
export const GAME_CATCHPHRASE = '返す答えはいつも多数派。質問で1字に絞り込め。';

export function getPublicShareUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const { protocol, hostname, origin, pathname } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return null;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return null;
  return `${origin}${pathname}`;
}

export function buildEmojiTrail(game: GameState<KanjiEntry>): string {
  const icons: string[] = game.history.map(item => {
    if (item.type === 'question') {
      return item.answer === 'yes' ? '🟢' : '🔴';
    }
    return item.outcome === 'correct' ? '✨' : '❌';
  });
  if (game.status === 'surrendered') {
    icons.push('🏳️');
  }
  if (icons.length <= 25) return icons.join('');
  return `${icons.slice(0, 22).join('')}…(${game.history.length}手)`;
}

export function buildShareText(
  game: GameState<KanjiEntry>,
  isNewBest: boolean,
  customUrl?: string | null
): string {
  const modeLabel = game.usedCountDisplay ? '候補数表示あり' : '候補数非表示';
  const trail = buildEmojiTrail(game);
  const url = customUrl !== undefined ? customUrl : getPublicShareUrl();

  const lines: string[] = [`${GAME_TITLE}（教育漢字 1,026）`];

  if (game.status === 'won' && game.wonId) {
    const bestTag = isNewBest ? ' 🏆自己ベスト更新！' : '';
    lines.push(
      `【クリア】お題「${game.wonId}」を ${game.turnCount}手 で当てました！（${modeLabel}）${bestTag}`
    );
  } else {
    lines.push(
      `【降参】${game.turnCount}手 でギブアップ（残り候補 ${game.candidates.length}字 / ${modeLabel}）`
    );
  }

  if (trail) {
    lines.push(trail);
  }

  lines.push('#漢字の名探偵 #教育漢字');
  if (url) {
    lines.push(url);
  }

  return lines.join('\n');
}

export function buildXIntentUrl(text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function renderResultCanvas(
  game: GameState<KanjiEntry>,
  isNewBest: boolean
): HTMLCanvasElement {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isWon = game.status === 'won';
  const wonEntry = isWon ? game.candidates[0] : null;

  const sansFont = '"Hiragino Maru Gothic ProN", "BIZ UDPGothic", "Yu Gothic UI", "Meiryo", sans-serif';
  const kanjiFont = '"UD Digi Kyokasho N-B", "Yu Mincho", "Hiragino Mincho ProN", serif';

  // --- Chalkboard Frame & Surface ---
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#b67d47';
  ctx.fillRect(10, 10, width - 20, height - 20);

  const grad = ctx.createRadialGradient(380, 220, 60, 600, 315, 760);
  grad.addColorStop(0, '#235641');
  grad.addColorStop(1, '#16392b');
  ctx.fillStyle = grad;
  ctx.fillRect(24, 24, width - 48, height - 48);

  // Subtle chalk dust texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let i = 0; i < 40; i++) {
    const cx = 60 + ((i * 197) % (width - 120));
    const cy = 60 + ((i * 131) % (height - 120));
    ctx.beginPath();
    ctx.arc(cx, cy, 18 + (i % 5) * 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two chalk sticks resting at bottom right
  ctx.fillStyle = '#f5f5f0';
  drawRoundedRect(ctx, width - 165, height - 34, 52, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#f7dc7a';
  drawRoundedRect(ctx, width - 102, height - 34, 42, 9, 3);
  ctx.fill();

  // --- Header Row ---
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7f9f5';
  ctx.font = `bold 32px ${sansFont}`;
  ctx.fillText(`${GAME_TITLE}`, 64, 78);

  const titleW = ctx.measureText(GAME_TITLE).width;
  ctx.fillStyle = '#f7dc7a';
  ctx.font = `bold 20px ${sansFont}`;
  ctx.fillText('教育漢字 1,026字', 64 + titleW + 18, 80);

  // Mode badge pill
  const modeText = game.usedCountDisplay ? '残り候補数：表示あり' : '残り候補数：非表示';
  ctx.font = `bold 20px ${sansFont}`;
  const modeW = ctx.measureText(modeText).width + 34;
  const badgeX = width - 64 - modeW;
  drawRoundedRect(ctx, badgeX, 58, modeW, 40, 20);
  ctx.fillStyle = game.usedCountDisplay ? 'rgba(255,255,255,0.16)' : 'rgba(247,220,122,0.22)';
  ctx.fill();
  ctx.strokeStyle = game.usedCountDisplay ? 'rgba(255,255,255,0.4)' : '#f7dc7a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = game.usedCountDisplay ? '#eef4f0' : '#f7dc7a';
  ctx.fillText(modeText, badgeX + 17, 79);

  // Divider line
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 118);
  ctx.lineTo(width - 64, 118);
  ctx.stroke();

  // --- Left Hero Box (国語ノート 十字リーダー) ---
  const boxX = 64;
  const boxY = 152;
  const boxSize = 290;

  drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(boxX + boxSize / 2, boxY + 12);
  ctx.lineTo(boxX + boxSize / 2, boxY + boxSize - 12);
  ctx.moveTo(boxX + 12, boxY + boxSize / 2);
  ctx.lineTo(boxX + boxSize - 12, boxY + boxSize / 2);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  if (isWon && wonEntry) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 186px ${kanjiFont}`;
    ctx.fillText(wonEntry.kanji, boxX + boxSize / 2, boxY + boxSize / 2 + 12);
  } else {
    ctx.fillStyle = '#f5a39b';
    ctx.font = `bold 72px ${kanjiFont}`;
    ctx.fillText('降参', boxX + boxSize / 2, boxY + 112);
    ctx.fillStyle = '#d9e6df';
    ctx.font = `bold 28px ${sansFont}`;
    ctx.fillText(`残り ${game.candidates.length}字`, boxX + boxSize / 2, boxY + 195);
    const sample = game.candidates
      .slice(0, 6)
      .map(k => k.kanji)
      .join(' ');
    ctx.font = `22px ${kanjiFont}`;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText(sample + (game.candidates.length > 6 ? ' …' : ''), boxX + boxSize / 2, boxY + 245);
  }
  ctx.textAlign = 'left';

  // --- Right Main Metrics ---
  const rx = 398;
  const statusLabel = isWon ? 'クリア！' : 'ギブアップ';
  ctx.font = `bold 30px ${sansFont}`;
  ctx.fillStyle = isWon ? '#95e2b4' : '#f5a39b';
  ctx.fillText(statusLabel, rx, 178);

  if (isWon && isNewBest) {
    const tagX = rx + 148;
    drawRoundedRect(ctx, tagX, 158, 154, 36, 18);
    ctx.fillStyle = '#f7dc7a';
    ctx.fill();
    ctx.fillStyle = '#223328';
    ctx.font = `bold 19px ${sansFont}`;
    ctx.fillText('★ NEW BEST', tagX + 18, 177);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 86px ${sansFont}`;
  const turnText = `${game.turnCount}手`;
  ctx.fillText(turnText, rx, 260);
  const turnW = ctx.measureText(turnText).width;

  ctx.fillStyle = '#c6dad0';
  ctx.font = `24px ${sansFont}`;
  ctx.fillText(
    `（質問 ${game.questionCount}回 ・ 誤答 ${game.wrongGuessCount}回）`,
    rx + turnW + 14,
    274
  );

  ctx.font = `22px ${sansFont}`;
  ctx.fillStyle = '#d9e8e0';
  if (wonEntry) {
    const meta = `小学${wonEntry.grade}年生  ｜  総画 ${wonEntry.strokes}画（部首 ${wonEntry.radicalStrokes}＋残り ${wonEntry.remainingStrokes}）  ｜  ${formatRadicalLabel(wonEntry.radicalId)}`;
    ctx.fillText(meta, rx, 336, width - rx - 64);
  } else {
    ctx.fillText(
      `教育漢字 1,026字 から ${game.candidates.length}字 まで絞り込みました`,
      rx,
      336
    );
  }

  // --- Narrowing Trajectory Bar Chart ---
  const chartX = rx;
  const chartY = 376;
  const chartW = width - rx - 64;
  const chartH = 156;

  drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Chart Header + Top-Right Legend
  ctx.fillStyle = '#c6dad0';
  ctx.font = `bold 18px ${sansFont}`;
  ctx.fillText(`絞り込みの推移（1,026 → ${game.candidates.length}）`, chartX + 20, chartY + 26);

  ctx.font = `14px ${sansFont}`;
  const legendItems = [
    { color: '#73d49b', label: 'はい' },
    { color: '#f0867a', label: 'いいえ' },
    { color: '#f2b866', label: '誤答' },
    { color: '#f7dc7a', label: '正解' },
  ];
  let lx = chartX + chartW - 246;
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.fillRect(lx, chartY + 20, 10, 10);
    ctx.fillStyle = '#c6dad0';
    ctx.fillText(item.label, lx + 14, chartY + 26);
    lx += 58;
  }

  const steps = game.history;
  if (steps.length > 0) {
    const padX = 20;
    const innerW = chartW - padX * 2;
    const maxBarH = 78;
    const baseY = chartY + chartH - 28;
    const MAX_DIRECT_BARS = 120;

    const getStepColor = (step: (typeof steps)[number]) => {
      if (step.type === 'question') {
        return step.answer === 'yes' ? '#73d49b' : '#f0867a';
      }
      return step.outcome === 'correct' ? '#f7dc7a' : '#f2b866';
    };

    const drawStepBar = (
      step: (typeof steps)[number],
      bx: number,
      bw: number,
      radius: number
    ) => {
      const ratio = Math.max(0.08, Math.log2(Math.max(1, step.afterCount) + 1) / Math.log2(1027));
      const bh = Math.round(maxBarH * ratio);
      const by = baseY - bh;
      ctx.fillStyle = getStepColor(step);
      drawRoundedRect(ctx, bx, by, bw, bh, radius);
      ctx.fill();
    };

    let lastBarRight = chartX + padX;

    if (steps.length <= MAX_DIRECT_BARS) {
      const n = steps.length;
      const gap = n <= 16 ? 8 : n <= 35 ? 4 : n <= 65 ? 2.5 : 1.5;
      const barW = Math.min(44, (innerW - gap * (n - 1)) / n);
      const radius = barW >= 10 ? 4 : barW >= 5 ? 2 : 1;

      steps.forEach((step, idx) => {
        const bx = chartX + padX + idx * (barW + gap);
        drawStepBar(step, bx, barW, radius);
        lastBarRight = bx + barW;
      });
    } else {
      // >120 steps: show opening 35 + ellipsis + closing 65 so every bar stays crisp
      const headCount = 35;
      const tailCount = 65;
      const omitted = steps.length - headCount - tailCount;
      const ellipsisW = 68;
      const gap = 1.5;
      const barW = (innerW - ellipsisW - gap * (headCount + tailCount - 2)) / (headCount + tailCount);
      const radius = 1.5;

      let cursorX = chartX + padX;
      for (let i = 0; i < headCount; i++) {
        drawStepBar(steps[i], cursorX, barW, radius);
        cursorX += barW + gap;
      }

      // Ellipsis indicator
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = `bold 14px ${sansFont}`;
      ctx.textAlign = 'center';
      ctx.fillText(`… +${omitted} …`, cursorX + ellipsisW / 2 - gap / 2, baseY - maxBarH / 2 + 4);
      ctx.textAlign = 'left';
      cursorX += ellipsisW;

      for (let i = steps.length - tailCount; i < steps.length; i++) {
        drawStepBar(steps[i], cursorX, barW, radius);
        lastBarRight = cursorX + barW;
        cursorX += barW + gap;
      }
    }

    // Subtle baseline & start/end axis labels
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartX + padX, baseY + 3);
    ctx.lineTo(chartX + chartW - padX, baseY + 3);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = `13px ${sansFont}`;
    ctx.fillText('1手目', chartX + padX, chartY + chartH - 11);
    const endLabel = isWon ? `正解（${game.turnCount}手）` : `${game.turnCount}手目`;
    ctx.textAlign = 'right';
    ctx.fillText(endLabel, Math.max(chartX + padX + 120, lastBarRight), chartY + chartH - 11);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = `18px ${sansFont}`;
    ctx.fillText('質問履歴なし', chartX + 20, chartY + 86);
  }

  // --- Footer ---
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `18px ${sansFont}`;
  ctx.fillText(`${GAME_CATCHPHRASE}（現行学習指導要領 教育漢字 1,026字）`, 64, height - 58);

  return canvas;
}

export function generateResultImageDataUrl(
  game: GameState<KanjiEntry>,
  isNewBest: boolean
): string {
  const canvas = renderResultCanvas(game, isNewBest);
  return canvas.toDataURL('image/png');
}

export async function generateResultImageBlob(
  game: GameState<KanjiEntry>,
  isNewBest: boolean
): Promise<Blob | null> {
  const canvas = renderResultCanvas(game, isNewBest);
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), 'image/png');
  });
}
