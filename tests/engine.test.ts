import { describe, expect, it } from 'vitest';
import {
  createGame,
  evaluateGuess,
  evaluateQuestion,
  surrenderGame,
} from '../src/engine/adversarialEngine';
import {
  ALL_KANJI,
  ALL_RADICALS,
  GRADE_COUNTS,
  KANJI_BY_CHAR,
  RADICAL_BY_ID,
} from '../src/kanji/dataset';
import { buildKanjiQuestion } from '../src/kanji/predicates';
import { buildEmojiTrail, buildShareText, buildXIntentUrl } from '../src/utils/shareResult';

describe('Kyōiku Kanji 1,026 Dataset Integrity', () => {
  it('contains exactly 1,026 unique kanji with current 2020 curriculum grade counts', () => {
    expect(ALL_KANJI.length).toBe(1026);
    expect(KANJI_BY_CHAR.size).toBe(1026);
    expect(GRADE_COUNTS).toEqual({
      1: 80,
      2: 160,
      3: 200,
      4: 202,
      5: 193,
      6: 191,
    });
  });

  it('satisfies strokes === radicalStrokes + remainingStrokes for every kanji', () => {
    for (const k of ALL_KANJI) {
      expect(k.radicalStrokes).toBeGreaterThan(0);
      expect(k.remainingStrokes).toBeGreaterThanOrEqual(0);
      expect(k.strokes).toBe(k.radicalStrokes + k.remainingStrokes);
      expect(RADICAL_BY_ID.has(k.radicalId)).toBe(true);
    }
  });

  it('stores kun-yomi stems without okurigana (e.g. 食 -> た, く)', () => {
    const shoku = KANJI_BY_CHAR.get('食')!;
    expect(shoku.kunyomi).toContain('た');
    expect(shoku.kunyomi).toContain('く');
    expect(shoku.kunyomi).not.toContain('たべる');
    expect(shoku.kunyomiDisplay).toContain('た(べる)');
  });

  it('maps radical glyphs accurately and lists all possible stroke counts per radical', () => {
    const ko = ALL_RADICALS.find(r => r.primaryName === 'こ')!;
    expect(ko.baseChar).toBe('子');
    expect(ko.displayGlyph).toBe('子');

    const kawa = ALL_RADICALS.find(r => r.primaryName === 'かわ')!;
    expect(kawa.baseChar).toBe('巛');
    expect(kawa.displayGlyph).toBe('川・巛');

    const mizu = ALL_RADICALS.find(r => r.baseChar === '水')!;
    expect(mizu.strokeCounts).toContain(3);
    expect(mizu.strokeCounts).toContain(4);

    const kusa = ALL_RADICALS.find(r => r.baseChar === '艸')!;
    expect(kusa.strokeCounts).toContain(3);
    expect(kusa.strokeCounts).toContain(6);

    for (const k of ALL_KANJI) {
      const r = RADICAL_BY_ID.get(k.radicalId)!;
      expect(r.strokeCounts).toContain(k.radicalStrokes);
    }
  });
});

describe('Kanji Question Predicates (OR semantics)', () => {
  it('evaluates multi-value stroke questions as OR', () => {
    const q = buildKanjiQuestion({ kind: 'stroke', target: 'total', values: [1, 2] });
    expect(q.predicate(KANJI_BY_CHAR.get('一')!)).toBe(true);
    expect(q.predicate(KANJI_BY_CHAR.get('二')!)).toBe(true);
    expect(q.predicate(KANJI_BY_CHAR.get('三')!)).toBe(false);
  });

  it('evaluates radical strokes and remaining strokes accurately', () => {
    const umi = KANJI_BY_CHAR.get('海')!; // 9 strokes = 氵(3) + 毎(6)
    const qRad = buildKanjiQuestion({ kind: 'stroke', target: 'radical', values: [3] });
    const qRem = buildKanjiQuestion({ kind: 'stroke', target: 'remaining', values: [6] });
    expect(qRad.predicate(umi)).toBe(true);
    expect(qRem.predicate(umi)).toBe(true);
  });

  it('evaluates reading questions with katakana normalization and kun-yomi stem matching', () => {
    const shoku = KANJI_BY_CHAR.get('食')!;
    const qOn = buildKanjiQuestion({
      kind: 'reading',
      scope: 'on',
      matchMode: 'exact',
      values: ['ショク'],
    });
    expect(qOn.predicate(shoku)).toBe(true);

    const qKunExact = buildKanjiQuestion({
      kind: 'reading',
      scope: 'kun',
      matchMode: 'exact',
      values: ['た'],
    });
    expect(qKunExact.predicate(shoku)).toBe(true);

    const qKunOkuri = buildKanjiQuestion({
      kind: 'reading',
      scope: 'kun',
      matchMode: 'contains',
      values: ['たべる'],
    });
    expect(qKunOkuri.predicate(shoku)).toBe(false);
  });

  it('evaluates radical position and specific radical OR conditions', () => {
    const umi = KANJI_BY_CHAR.get('海')!;
    const qPos = buildKanjiQuestion({
      kind: 'radical_position',
      values: ['へん', 'かまえ'],
    });
    expect(qPos.predicate(umi)).toBe(true);
  });
});

describe('Adversarial Akinator Engine', () => {
  it('always returns the larger partition', () => {
    let state = createGame(ALL_KANJI);
    // Asking grade 1 (80 kanji) vs others (946 kanji) must answer 'no'
    const q = buildKanjiQuestion({ kind: 'grade', values: [1] });
    state = evaluateQuestion(state, {
      questionText: q.questionText,
      shortTag: q.shortTag,
      predicate: q.predicate,
      isCountCurrentlyVisible: false,
    });
    expect(state.candidates.length).toBe(946);
    expect(state.history[0].type === 'question' && state.history[0].answer).toBe('no');
    expect(state.usedCountDisplay).toBe(false);
    expect(state.turnCount).toBe(1);
  });

  it('breaks ties randomly using rng', () => {
    const two = [KANJI_BY_CHAR.get('一')!, KANJI_BY_CHAR.get('二')!];
    const q = buildKanjiQuestion({ kind: 'stroke', target: 'total', values: [1] });

    const sYes = evaluateQuestion(createGame(two), {
      questionText: q.questionText,
      shortTag: q.shortTag,
      predicate: q.predicate,
      isCountCurrentlyVisible: true,
      rng: () => 0.1,
    });
    expect(sYes.candidates.map(k => k.kanji)).toEqual(['一']);
    expect(sYes.history[0].type === 'question' && sYes.history[0].wasTie).toBe(true);
    expect(sYes.usedCountDisplay).toBe(true);

    const sNo = evaluateQuestion(createGame(two), {
      questionText: q.questionText,
      shortTag: q.shortTag,
      predicate: q.predicate,
      isCountCurrentlyVisible: false,
      rng: () => 0.9,
    });
    expect(sNo.candidates.map(k => k.kanji)).toEqual(['二']);
  });

  it('always judges guess as miss when 2+ candidates remain, removes guessed kanji, and counts turn', () => {
    const two = [KANJI_BY_CHAR.get('一')!, KANJI_BY_CHAR.get('二')!];
    let state = createGame(two);

    // Guess '一' while 2 remain -> miss, removes '一', leaving '二', turnCount = 1
    state = evaluateGuess(state, {
      guessedId: '一',
      getId: k => k.kanji,
      isCountCurrentlyVisible: false,
    });
    expect(state.status).toBe('playing');
    expect(state.candidates.map(k => k.kanji)).toEqual(['二']);
    expect(state.wrongGuessCount).toBe(1);
    expect(state.turnCount).toBe(1);

    // Now 1 candidate ('二') remains -> guessing '三' is still a miss, leaving '二', turnCount = 2
    state = evaluateGuess(state, {
      guessedId: '三',
      getId: k => k.kanji,
      isCountCurrentlyVisible: false,
    });
    expect(state.status).toBe('playing');
    expect(state.candidates.map(k => k.kanji)).toEqual(['二']);
    expect(state.wrongGuessCount).toBe(2);
    expect(state.turnCount).toBe(2);

    // Guessing '二' wins!
    state = evaluateGuess(state, {
      guessedId: '二',
      getId: k => k.kanji,
      isCountCurrentlyVisible: false,
    });
    expect(state.status).toBe('won');
    expect(state.wonId).toBe('二');
    expect(state.turnCount).toBe(2);
    expect(state.usedCountDisplay).toBe(false);
  });

  it('supports surrender preserving remaining candidates', () => {
    const two = [KANJI_BY_CHAR.get('一')!, KANJI_BY_CHAR.get('二')!];
    const state = surrenderGame(createGame(two));
    expect(state.status).toBe('surrendered');
    expect(state.candidates.length).toBe(2);
  });
});

describe('Share Result Formatting', () => {
  it('generates X intent URL and share text for clear and surrender', () => {
    const two = [KANJI_BY_CHAR.get('一')!, KANJI_BY_CHAR.get('二')!];
    let state = createGame(two);
    const q = buildKanjiQuestion({ kind: 'stroke', target: 'total', values: [1] });
    state = evaluateQuestion(state, {
      questionText: q.questionText,
      shortTag: q.shortTag,
      predicate: q.predicate,
      isCountCurrentlyVisible: false,
      rng: () => 0.1,
    });
    const won = evaluateGuess(state, {
      guessedId: '一',
      getId: k => k.kanji,
      isCountCurrentlyVisible: false,
    });

    expect(buildEmojiTrail(won)).toBe('🟢✨');
    const winText = buildShareText(won, true, 'https://example.com/');
    expect(winText).toContain('漢字の名探偵');
    expect(winText).toContain('【クリア】お題「一」を 1手 で当てました！');
    expect(winText).toContain('#漢字の名探偵 #教育漢字');
    expect(winText).toContain('候補数非表示');
    expect(winText).toContain('自己ベスト更新');
    expect(winText).toContain('https://example.com/');
    expect(buildXIntentUrl(winText)).toContain('https://twitter.com/intent/tweet?text=');

    const surr = surrenderGame(createGame(two));
    const surrText = buildShareText(surr, false, null);
    expect(surrText).toContain('【降参】0手 でギブアップ（残り候補 2字 / 候補数非表示）');
    expect(surrText).toContain('🏳️');
  });
});
