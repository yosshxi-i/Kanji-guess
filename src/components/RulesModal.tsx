import { BookOpen, X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-soft-text)]">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">ルール説明</h2>
              <p className="text-xs text-[var(--text-muted)]">
                漢字の名探偵（教育漢字 1,026字）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-[var(--text-main)]">
          <section className="space-y-1.5">
            <h3 className="font-display font-bold">1. 基本ルール（お題は決まっていない！）</h3>
            <p className="text-[var(--text-muted)]">
              現行学習指導要領の<strong className="text-[var(--text-main)]">教育漢字 1,026字</strong>からスタートします。
              事前にお題は決めず、質問に対して常に
              <strong className="text-[var(--text-main)]">「残り候補がより多くなる答え（はい／いいえ）」</strong>
              が返ります（同数の場合はランダム）。
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              ※ 1,026択を2択の質問で1つに絞り込む理論上の最少手数は{' '}
              <strong className="text-[var(--text-main)]">11手</strong> です。
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display font-bold">2. クリア条件とハズレ解答</h3>
            <ul className="list-disc space-y-1 pl-5 text-[var(--text-muted)]">
              <li>
                候補を<strong className="text-[var(--text-main)]">1つだけ</strong>に絞り込み、その漢字を解答するとクリアです。
              </li>
              <li>
                候補が2つ以上残っている状態で解答すると必ず<strong className="text-[var(--text-main)]">ハズレ</strong>になり、その漢字は候補から除外され、手数に +1 されます（記録手数 ＝ 質問回数 ＋ ハズレ回数）。
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display font-bold">3. 使える4種類の質問（すべてOR条件で複数指定OK）</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-bold text-[var(--primary)]">画数</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  総画・部首画数・部首を除いた画数で指定。変形部首は実際の字形の画数（氵・艹・辶＝3画など）です。
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-bold text-[var(--primary)]">部首</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  構成（へん・かまえ等）または具体的な部首そのもの（さんずい・きへん等）で指定できます。
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-bold text-[var(--primary)]">読み</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  音読み・訓読み・両方 × 含む／完全一致。常用漢字表準拠で、訓読みは送り仮名を除いた語幹（例：「食べる」→「た」）で判定します。
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <div className="text-xs font-bold text-[var(--primary)]">学年</div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  現行学習指導要領の配当学年（小学1〜6年生）で指定できます。
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display font-bold">4. 残り候補数の表示トグルと降参</h3>
            <ul className="list-disc space-y-1 pl-5 text-[var(--text-muted)]">
              <li>
                最初の質問以降に1度でも残り候補数を表示すると、そのゲームは「候補数表示あり」として記録されます。完走まで非表示のままクリアすると「候補数非表示」の最短記録として別枠保存されます。
              </li>
              <li>
                行き詰まったときは<strong className="text-[var(--text-main)]">「降参」</strong>ボタンで終了し、残っていた候補漢字の一覧を確認できます。
              </li>
            </ul>
          </section>

          <section className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
            <h3 className="font-display text-xs font-bold text-[var(--text-muted)]">
              5. データ出典・クレジット
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--text-muted)]">
              <li>
                教育漢字配当・音訓データ：文部科学省「学習指導要領（学年別漢字配当表）」「常用漢字表」（公開データセット{' '}
                <a
                  href="https://github.com/mimneko/kanji-data"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[var(--primary)]"
                >
                  mimneko/kanji-data
                </a>
                、
                <a
                  href="https://github.com/st-man-hori/kyoiku-kanji-api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[var(--primary)]"
                >
                  st-man-hori/kyoiku-kanji-api
                </a>{' '}
                を参照）
              </li>
              <li>
                部首・部首構成データ：
                <a
                  href="https://kanjialive.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[var(--primary)]"
                >
                  Kanji alive
                </a>{' '}
                （
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[var(--primary)]"
                >
                  CC BY 4.0
                </a>
                ）をもとに一部加工・補完して使用しています。
              </li>
            </ul>
          </section>
        </div>

        <div className="flex justify-end border-t border-[var(--border-subtle)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-bold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)]"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
