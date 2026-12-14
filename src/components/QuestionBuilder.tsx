import { useMemo, useState } from 'react';
import { Plus, Search, Send, X } from 'lucide-react';
import {
  ALL_RADICALS,
  GRADE_COUNTS,
  MAX_RADICAL_STROKES,
  MAX_REMAINING_STROKES,
  MAX_TOTAL_STROKES,
} from '../kanji/dataset';
import { parseReadingTokens } from '../kanji/normalize';
import { buildKanjiQuestion } from '../kanji/predicates';
import {
  RADICAL_POSITIONS,
  type KanjiQuestion,
  type RadicalPosition,
  type ReadingMatchMode,
  type ReadingScope,
  type StrokeTarget,
} from '../kanji/types';

type BuilderTab = 'stroke' | 'radical' | 'reading' | 'grade';

const GOJUON_ROWS: { label: string; chars: string[] }[] = [
  { label: 'あ行', chars: ['あ', 'い', 'う', 'え', 'お'] },
  { label: 'か行', chars: ['か', 'き', 'く', 'け', 'こ'] },
  { label: 'さ行', chars: ['さ', 'し', 'す', 'せ', 'そ'] },
  { label: 'た行', chars: ['た', 'ち', 'つ', 'て', 'と'] },
  { label: 'な行', chars: ['な', 'に', 'ぬ', 'ね', 'の'] },
  { label: 'は行', chars: ['は', 'ひ', 'ふ', 'へ', 'ほ'] },
  { label: 'ま行', chars: ['ま', 'み', 'む', 'め', 'も'] },
  { label: 'や行', chars: ['や', 'ゆ', 'よ'] },
  { label: 'ら行', chars: ['ら', 'り', 'る', 'れ', 'ろ'] },
  { label: 'わ行・ん', chars: ['わ', 'を', 'ん'] },
];

const RADICAL_STROKE_FILTERS: { id: string; label: string; test: (s: number) => boolean }[] = [
  { id: 'all', label: 'すべて', test: () => true },
  { id: '1', label: '1画', test: s => s === 1 },
  { id: '2', label: '2画', test: s => s === 2 },
  { id: '3', label: '3画', test: s => s === 3 },
  { id: '4', label: '4画', test: s => s === 4 },
  { id: '5', label: '5画', test: s => s === 5 },
  { id: '6', label: '6画', test: s => s === 6 },
  { id: '7', label: '7画', test: s => s === 7 },
  { id: '8+', label: '8画〜', test: s => s >= 8 },
];

interface QuestionBuilderProps {
  nextStepNumber: number;
  disabled: boolean;
  onSubmitQuestion: (question: KanjiQuestion) => void;
}

export function QuestionBuilder({
  nextStepNumber,
  disabled,
  onSubmitQuestion,
}: QuestionBuilderProps) {
  const [activeTab, setActiveTab] = useState<BuilderTab>('stroke');

  // Stroke state
  const [strokeTarget, setStrokeTarget] = useState<StrokeTarget>('total');
  const [selectedStrokes, setSelectedStrokes] = useState<number[]>([]);

  // Radical state
  const [radicalMode, setRadicalMode] = useState<'position' | 'specific'>('position');
  const [selectedPositions, setSelectedPositions] = useState<RadicalPosition[]>([]);
  const [selectedRadicalIds, setSelectedRadicalIds] = useState<number[]>([]);
  const [radicalQuery, setRadicalQuery] = useState('');
  const [radicalStrokeFilter, setRadicalStrokeFilter] = useState('all');

  // Reading state
  const [readingScope, setReadingScope] = useState<ReadingScope>('both');
  const [readingMatch, setReadingMatch] = useState<ReadingMatchMode>('contains');
  const [readingInput, setReadingInput] = useState('');
  const [readingTokens, setReadingTokens] = useState<string[]>([]);
  const [readingError, setReadingError] = useState<string | null>(null);

  // Grade state
  const [selectedGrades, setSelectedGrades] = useState<number[]>([]);

  const strokeRange = useMemo(() => {
    if (strokeTarget === 'total') return { min: 1, max: MAX_TOTAL_STROKES };
    if (strokeTarget === 'radical') return { min: 1, max: MAX_RADICAL_STROKES };
    return { min: 0, max: MAX_REMAINING_STROKES };
  }, [strokeTarget]);

  const strokeNumbers = useMemo(() => {
    const arr: number[] = [];
    for (let i = strokeRange.min; i <= strokeRange.max; i++) arr.push(i);
    return arr;
  }, [strokeRange]);

  const filteredRadicals = useMemo(() => {
    const q = radicalQuery.trim().toLowerCase();
    const filterObj = RADICAL_STROKE_FILTERS.find(f => f.id === radicalStrokeFilter);
    return ALL_RADICALS.filter(r => {
      if (filterObj && !r.strokeCounts.some(s => filterObj.test(s))) return false;
      if (!q) return true;
      return (
        r.displayGlyph.includes(q) ||
        r.baseChar.includes(q) ||
        r.names.some(n => n.includes(q))
      );
    });
  }, [radicalQuery, radicalStrokeFilter]);

  const currentQuestion: KanjiQuestion | null = useMemo(() => {
    if (activeTab === 'stroke') {
      const valid = selectedStrokes.filter(
        n => n >= strokeRange.min && n <= strokeRange.max
      );
      if (valid.length === 0) return null;
      return { kind: 'stroke', target: strokeTarget, values: valid };
    }
    if (activeTab === 'radical') {
      if (radicalMode === 'position') {
        if (selectedPositions.length === 0) return null;
        return { kind: 'radical_position', values: selectedPositions };
      }
      if (selectedRadicalIds.length === 0) return null;
      return { kind: 'radical_id', values: selectedRadicalIds };
    }
    if (activeTab === 'reading') {
      if (readingTokens.length === 0) return null;
      return {
        kind: 'reading',
        scope: readingScope,
        matchMode: readingMatch,
        values: readingTokens,
      };
    }
    if (selectedGrades.length === 0) return null;
    return { kind: 'grade', values: selectedGrades };
  }, [
    activeTab,
    strokeTarget,
    selectedStrokes,
    strokeRange,
    radicalMode,
    selectedPositions,
    selectedRadicalIds,
    readingScope,
    readingMatch,
    readingTokens,
    selectedGrades,
  ]);

  const previewText = useMemo(() => {
    if (!currentQuestion) {
      if (activeTab === 'stroke') return '画数を1つ以上選択してください';
      if (activeTab === 'radical')
        return radicalMode === 'position'
          ? '部首の構成を1つ以上選択してください'
          : '具体的な部首を1つ以上選択してください';
      if (activeTab === 'reading') return '読み（ひらがな・カタカナ）を1つ以上追加してください';
      return '学年を1つ以上選択してください';
    }
    return buildKanjiQuestion(currentQuestion).questionText;
  }, [currentQuestion, activeTab, radicalMode]);

  function handleChangeStrokeTarget(next: StrokeTarget) {
    setStrokeTarget(next);
    const min = next === 'remaining' ? 0 : 1;
    const max =
      next === 'total'
        ? MAX_TOTAL_STROKES
        : next === 'radical'
          ? MAX_RADICAL_STROKES
          : MAX_REMAINING_STROKES;
    setSelectedStrokes(prev => prev.filter(n => n >= min && n <= max));
  }

  function toggleStroke(n: number) {
    setSelectedStrokes(prev =>
      prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n].sort((a, b) => a - b)
    );
  }

  function togglePosition(pos: RadicalPosition) {
    setSelectedPositions(prev =>
      prev.includes(pos) ? prev.filter(x => x !== pos) : [...prev, pos]
    );
  }

  function toggleRadicalId(id: number) {
    setSelectedRadicalIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  function handleAddReading() {
    if (!readingInput.trim()) return;
    const tokens = parseReadingTokens(readingInput);
    if (tokens.length === 0) {
      setReadingError('ひらがな・カタカナのみ入力できます（例: か, しょ, コウ）');
      return;
    }
    setReadingError(null);
    setReadingTokens(prev => [...new Set([...prev, ...tokens])]);
    setReadingInput('');
  }

  function toggleGrade(g: number) {
    setSelectedGrades(prev =>
      prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g].sort((a, b) => a - b)
    );
  }

  function handleSubmit() {
    if (!currentQuestion || disabled) return;
    onSubmitQuestion(currentQuestion);
  }

  const subBtnActive =
    'border-[var(--primary-soft-border)] bg-[var(--primary-soft)] text-[var(--primary-soft-text)]';
  const subBtnInactive =
    'border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--primary)]';

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            質問を作成
          </h2>
          <span className="rounded-full border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--text-main)]">
            第 {nextStepNumber} 手
          </span>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          複数選択はすべて「いずれか（OR条件）」で判定
        </span>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-1">
        {(
          [
            { id: 'stroke', label: '画数' },
            { id: 'radical', label: '部首' },
            { id: 'reading', label: '読み' },
            { id: 'grade', label: '学年' },
          ] as { id: BuilderTab; label: string }[]
        ).map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: STROKE */}
      {activeTab === 'stroke' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'total', label: '総画数' },
                { id: 'radical', label: '部首の画数' },
                { id: 'remaining', label: '部首を除いた画数' },
              ] as { id: StrokeTarget; label: string }[]
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleChangeStrokeTarget(m.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  strokeTarget === m.id ? subBtnActive : subBtnInactive
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-muted)]">画数をタップして複数選択：</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const mid = Math.floor((strokeRange.min + strokeRange.max) / 2);
                  setSelectedStrokes(strokeNumbers.filter(n => n <= mid));
                }}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                {strokeRange.min}〜{Math.floor((strokeRange.min + strokeRange.max) / 2)}画
              </button>
              <button
                type="button"
                onClick={() => {
                  const mid = Math.floor((strokeRange.min + strokeRange.max) / 2);
                  setSelectedStrokes(strokeNumbers.filter(n => n > mid));
                }}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                {Math.floor((strokeRange.min + strokeRange.max) / 2) + 1}画〜
              </button>
              <button
                type="button"
                onClick={() => setSelectedStrokes(strokeNumbers.filter(n => n % 2 === 0))}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                偶数
              </button>
              <button
                type="button"
                onClick={() => setSelectedStrokes(strokeNumbers.filter(n => n % 2 === 1))}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                奇数
              </button>
              <button
                type="button"
                onClick={() => setSelectedStrokes([])}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-muted)] hover:border-[var(--no-border)] hover:text-[var(--no-text)]"
              >
                クリア
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-10">
            {strokeNumbers.map(n => {
              const active = selectedStrokes.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleStroke(n)}
                  className={`cursor-pointer rounded-lg py-2 font-mono text-xs font-bold transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs'
                      : 'border border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--primary)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: RADICAL */}
      {activeTab === 'radical' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRadicalMode('position')}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                radicalMode === 'position' ? subBtnActive : subBtnInactive
              }`}
            >
              構成（へん・かまえ等）で聞く
            </button>
            <button
              type="button"
              onClick={() => setRadicalMode('specific')}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                radicalMode === 'specific' ? subBtnActive : subBtnInactive
              }`}
            >
              具体的な部首で聞く（全{ALL_RADICALS.length}種）
            </button>
          </div>

          {radicalMode === 'position' ? (
            <div className="space-y-2">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedPositions([])}
                  className="cursor-pointer text-xs text-[var(--text-muted)] hover:text-[var(--no-text)]"
                >
                  選択クリア
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RADICAL_POSITIONS.map(pos => {
                  const active = selectedPositions.includes(pos.id);
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => togglePosition(pos.id)}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? 'border-[var(--primary-soft-border)] bg-[var(--primary-soft)]'
                          : 'border-[var(--border-main)] bg-[var(--bg-surface)] hover:border-[var(--primary)]'
                      }`}
                    >
                      <div
                        className={`text-xs font-bold ${
                          active ? 'text-[var(--primary-soft-text)]' : 'text-[var(--text-main)]'
                        }`}
                      >
                        {pos.label}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
                        {pos.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-faint)]" />
                <input
                  type="text"
                  value={radicalQuery}
                  onChange={e => setRadicalQuery(e.target.value)}
                  placeholder="部首名・読みで検索（例: さんずい、きへん、水、くさ...）"
                  className="w-full rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] py-2 pr-8 pl-9 text-xs text-[var(--text-main)] focus:border-[var(--primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
                />
                {radicalQuery && (
                  <button
                    type="button"
                    onClick={() => setRadicalQuery('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[var(--text-faint)] hover:text-[var(--text-main)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap gap-1">
                  {RADICAL_STROKE_FILTERS.map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRadicalStrokeFilter(f.id)}
                      className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        radicalStrokeFilter === f.id
                          ? 'bg-[var(--primary)] text-[var(--primary-fg)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {selectedRadicalIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedRadicalIds([])}
                    className="cursor-pointer text-xs text-[var(--no-text)] hover:underline"
                  >
                    選択中({selectedRadicalIds.length})をクリア
                  </button>
                )}
              </div>

              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
                {filteredRadicals.map(r => {
                  const active = selectedRadicalIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleRadicalId(r.id)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 text-xs transition-all ${
                        active
                          ? 'bg-[var(--primary)] font-semibold text-[var(--primary-fg)] shadow-xs'
                          : 'border border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--primary)]'
                      }`}
                      title={`別名: ${r.names.join('・')} ／ 画数: ${r.strokeCounts.join('・')}画（教育漢字 ${r.count}字）`}
                    >
                      <span className="font-kanji">{r.displayGlyph}</span>
                      <span
                        className={`ml-1 text-[11px] ${
                          active ? 'opacity-85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {r.primaryName}
                      </span>
                    </button>
                  );
                })}
                {filteredRadicals.length === 0 && (
                  <p className="w-full py-4 text-center text-xs text-[var(--text-faint)]">
                    該当する部首が見つかりません
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: READING */}
      {activeTab === 'reading' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'both', label: '音・訓どちらでも' },
                { id: 'on', label: '音読みのみ' },
                { id: 'kun', label: '訓読みのみ' },
              ] as { id: ReadingScope; label: string }[]
            ).map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => setReadingScope(s.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  readingScope === s.id ? subBtnActive : subBtnInactive
                }`}
              >
                {s.label}
              </button>
            ))}

            <span className="hidden h-5 w-px bg-[var(--border-main)] sm:inline-block" />

            {(
              [
                { id: 'contains', label: '〜を含む（部分一致）' },
                { id: 'exact', label: '完全一致' },
              ] as { id: ReadingMatchMode; label: string }[]
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setReadingMatch(m.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  readingMatch === m.id ? subBtnActive : subBtnInactive
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            ※ 訓読みは送り仮名を除いた漢字部分（語幹、例：「食べる」→「た」）で判定します。カタカナは自動でひらがなに変換されます。
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={readingInput}
              onChange={e => {
                setReadingInput(e.target.value);
                if (readingError) setReadingError(null);
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleAddReading();
                }
              }}
              placeholder="読みを入力（カンマ・スペース区切りで一括追加可、例: こう, しょう）"
              className="flex-1 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--primary)] focus:bg-[var(--bg-surface)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddReading}
              className="flex cursor-pointer items-center gap-1 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>追加</span>
            </button>
          </div>

          {readingError && (
            <p className="text-xs font-medium text-[var(--no-text)]">{readingError}</p>
          )}

          {/* Gojuon Row Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[var(--text-muted)]">行を追加：</span>
            {GOJUON_ROWS.map(row => (
              <button
                key={row.label}
                type="button"
                onClick={() => setReadingTokens(prev => [...new Set([...prev, ...row.chars])])}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                +{row.label}
              </button>
            ))}
            {readingTokens.length > 0 && (
              <button
                type="button"
                onClick={() => setReadingTokens([])}
                className="cursor-pointer rounded-md px-2 py-0.5 text-[11px] text-[var(--no-text)] hover:underline"
              >
                すべてクリア
              </button>
            )}
          </div>

          {/* Selected Reading Chips */}
          <div className="flex min-h-[34px] flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
            {readingTokens.length === 0 ? (
              <span className="text-xs text-[var(--text-faint)]">
                追加された読みがここに表示されます（OR条件）
              </span>
            ) : (
              readingTokens.map(tok => (
                <span
                  key={tok}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary-soft-text)]"
                >
                  {tok}
                  <button
                    type="button"
                    onClick={() => setReadingTokens(prev => prev.filter(x => x !== tok))}
                    className="cursor-pointer rounded-full p-0.5 hover:opacity-70"
                    aria-label={`${tok}を削除`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: GRADE */}
      {activeTab === 'grade' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-muted)]">
              現行学習指導要領（計1,026字）の配当学年を選択：
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedGrades([1, 2, 3])}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                1〜3年
              </button>
              <button
                type="button"
                onClick={() => setSelectedGrades([4, 5, 6])}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-main)] hover:border-[var(--primary)]"
              >
                4〜6年
              </button>
              <button
                type="button"
                onClick={() => setSelectedGrades([])}
                className="cursor-pointer rounded-md border border-[var(--border-main)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-muted)] hover:border-[var(--no-border)]"
              >
                クリア
              </button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map(g => {
              const active = selectedGrades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGrade(g)}
                  className={`cursor-pointer rounded-xl border p-3 text-center transition-all ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs'
                      : 'border-[var(--border-main)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--primary)]'
                  }`}
                >
                  <div className="text-sm font-bold">{g}年生</div>
                  <div
                    className={`mt-0.5 font-mono text-[11px] ${
                      active ? 'opacity-85' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {GRADE_COUNTS[g]}字
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Natural-Language Preview + Submit */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-main)] bg-[var(--bg-subtle)] p-3.5 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-0.5">
          <div className="text-[11px] font-semibold text-[var(--text-muted)]">質問プレビュー</div>
          <div
            className={`text-sm font-semibold break-words ${
              currentQuestion ? 'text-[var(--text-main)]' : 'text-[var(--text-faint)]'
            }`}
          >
            {previewText}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!currentQuestion || disabled}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-xs font-bold text-[var(--primary-fg)] shadow-xs transition-colors hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          <span>質問する</span>
        </button>
      </div>
    </div>
  );
}
