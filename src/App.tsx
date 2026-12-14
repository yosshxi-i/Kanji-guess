import { useEffect, useMemo, useState } from 'react';
import { ArchiveModal } from './components/ArchiveModal';
import { ConfirmModal } from './components/ConfirmModal';
import { GuessBar } from './components/GuessBar';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { QuestionBuilder } from './components/QuestionBuilder';
import { ResultPanel } from './components/ResultPanel';
import { RulesModal } from './components/RulesModal';
import {
  createGame,
  evaluateGuess,
  evaluateQuestion,
  surrenderGame,
} from './engine/adversarialEngine';
import type { GameState } from './engine/types';
import { ALL_KANJI } from './kanji/dataset';
import { buildKanjiQuestion } from './kanji/predicates';
import type { KanjiEntry, KanjiQuestion } from './kanji/types';
import {
  computeBestRecords,
  computeDiscoveredMap,
  loadPersistedData,
  savePersistedData,
  type PersistedData,
  type PlayLogRecord,
} from './storage/persistence';

export default function App() {
  const [persisted, setPersisted] = useState<PersistedData>(() => loadPersistedData());
  const [game, setGame] = useState<GameState<KanjiEntry>>(() => createGame(ALL_KANJI));
  const [confirmedShowInGame, setConfirmedShowInGame] = useState(false);
  const [lastMissMessage, setLastMissMessage] = useState<string | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  // Modals
  const [rulesOpen, setRulesOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [showCountConfirmOpen, setShowCountConfirmOpen] = useState(false);
  const [surrenderConfirmOpen, setSurrenderConfirmOpen] = useState(false);
  const [newGameConfirmOpen, setNewGameConfirmOpen] = useState(false);

  useEffect(() => {
    savePersistedData(persisted);
  }, [persisted]);

  const showCount = persisted.settings.showCount;
  const bestRecords = useMemo(() => computeBestRecords(persisted.playLogs), [persisted.playLogs]);
  const discoveredMap = useMemo(
    () => computeDiscoveredMap(persisted.playLogs),
    [persisted.playLogs]
  );

  function updateSettings(patch: Partial<PersistedData['settings']>) {
    setPersisted(prev => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }

  function appendPlayLog(record: PlayLogRecord) {
    setPersisted(prev => ({
      ...prev,
      playLogs: [record, ...prev.playLogs],
    }));
  }

  function startFreshGame() {
    setGame(createGame(ALL_KANJI));
    setConfirmedShowInGame(false);
    setLastMissMessage(null);
    setIsNewBest(false);
  }

  function handleRequestNewGame() {
    if (game.status === 'playing' && game.history.length > 0) {
      setNewGameConfirmOpen(true);
    } else {
      startFreshGame();
    }
  }

  function handleToggleCount() {
    if (game.status !== 'playing') return;

    if (showCount) {
      updateSettings({ showCount: false });
      return;
    }

    if (!confirmedShowInGame && !persisted.settings.skipShowCountConfirm) {
      setShowCountConfirmOpen(true);
      return;
    }

    applyShowCount(false);
  }

  function applyShowCount(dontAskAgain: boolean) {
    setConfirmedShowInGame(true);
    updateSettings({
      showCount: true,
      ...(dontAskAgain ? { skipShowCountConfirm: true } : {}),
    });
    if (game.history.length >= 1 && !game.usedCountDisplay) {
      setGame(prev => ({ ...prev, usedCountDisplay: true }));
    }
  }

  function handleSubmitQuestion(question: KanjiQuestion) {
    if (game.status !== 'playing') return;
    const built = buildKanjiQuestion(question);
    setLastMissMessage(null);
    setGame(prev =>
      evaluateQuestion(prev, {
        questionText: built.questionText,
        shortTag: built.shortTag,
        predicate: built.predicate,
        isCountCurrentlyVisible: showCount,
      })
    );
  }

  function handleSubmitGuess(kanjiChar: string) {
    if (game.status !== 'playing') return;
    const next = evaluateGuess(game, {
      guessedId: kanjiChar,
      getId: item => item.kanji,
      isCountCurrentlyVisible: showCount,
    });
    setGame(next);

    if (next.status === 'won') {
      setLastMissMessage(null);
      const beatOverall =
        bestRecords.overallBest === null || next.turnCount < bestRecords.overallBest;
      const beatHidden =
        !next.usedCountDisplay &&
        (bestRecords.hiddenBest === null || next.turnCount < bestRecords.hiddenBest);
      setIsNewBest(beatOverall || beatHidden);

      appendPlayLog({
        gameId: next.gameId,
        startedAt: next.startedAt,
        endedAt: next.endedAt ?? Date.now(),
        result: 'won',
        kanji: next.wonId,
        remainingCount: 1,
        turnCount: next.turnCount,
        questionCount: next.questionCount,
        wrongGuessCount: next.wrongGuessCount,
        countShownDuringPlay: next.usedCountDisplay,
        history: next.history,
      });
    } else {
      const lastEntry = next.history[next.history.length - 1];
      if (lastEntry && lastEntry.type === 'guess') {
        const reason = showCount
          ? lastEntry.beforeCount >= 2 && lastEntry.removedCandidate
            ? `「${kanjiChar}」はハズレです（候補から除外しました・手数＋1）`
            : `「${kanjiChar}」はハズレです（手数＋1）`
          : `「${kanjiChar}」はハズレです（手数＋1）`;
        setLastMissMessage(reason);
      }
    }
  }

  function handleConfirmSurrender() {
    setSurrenderConfirmOpen(false);
    const next = surrenderGame(game);
    setGame(next);
    setLastMissMessage(null);

    if (next.history.length > 0) {
      appendPlayLog({
        gameId: next.gameId,
        startedAt: next.startedAt,
        endedAt: next.endedAt ?? Date.now(),
        result: 'surrendered',
        kanji: null,
        remainingCount: next.candidates.length,
        remainingKanji: next.candidates.slice(0, 200).map(k => k.kanji),
        turnCount: next.turnCount,
        questionCount: next.questionCount,
        wrongGuessCount: next.wrongGuessCount,
        countShownDuringPlay: next.usedCountDisplay,
        history: next.history,
      });
    }
  }

  return (
    <div className="app-shell min-h-screen bg-[var(--bg-page)] text-[var(--text-main)]">
      <Header
        status={game.status}
        remainingCount={game.candidates.length}
        initialCount={game.initialCount}
        turnCount={game.turnCount}
        showCount={showCount}
        usedCountDisplay={game.usedCountDisplay}
        bestRecords={bestRecords}
        discoveredCount={discoveredMap.size}
        onToggleCount={handleToggleCount}
        onOpenRules={() => setRulesOpen(true)}
        onOpenArchive={() => setArchiveOpen(true)}
        onRequestSurrender={() => setSurrenderConfirmOpen(true)}
        onNewGame={handleRequestNewGame}
      />

      {/* Main 2-Column Logic Puzzle Layout */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-main)] bg-[var(--bg-surface)] shadow-sm">
          <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* LEFT COLUMN: Question Builder + Guess Bar (or Result Panel) */}
            <div className="flex flex-col justify-between gap-6 p-5 lg:col-span-7">
              {game.status === 'playing' ? (
                <>
                  <QuestionBuilder
                    nextStepNumber={game.history.length + 1}
                    disabled={false}
                    onSubmitQuestion={handleSubmitQuestion}
                  />
                  <GuessBar
                    disabled={false}
                    lastMissMessage={lastMissMessage}
                    onSubmitGuess={handleSubmitGuess}
                  />
                </>
              ) : (
                <ResultPanel
                  game={game}
                  isNewBest={isNewBest}
                  onNewGame={startFreshGame}
                  onOpenArchive={() => setArchiveOpen(true)}
                />
              )}
            </div>

            {/* RIGHT COLUMN: History & Constraints */}
            <div className="lg:col-span-5">
              <HistoryPanel
                history={game.history}
                questionCount={game.questionCount}
                wrongGuessCount={game.wrongGuessCount}
                turnCount={game.turnCount}
                status={game.status}
                showCount={showCount}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <ArchiveModal
        open={archiveOpen}
        playLogs={persisted.playLogs}
        onClose={() => setArchiveOpen(false)}
      />

      <ConfirmModal
        open={showCountConfirmOpen}
        title="残り候補数を表示しますか？"
        description={
          game.history.length >= 1
            ? '最初の質問以降に1度でも残り候補数を表示すると、このゲームは「残り候補数の表示あり」でのプレイとして記録されます。'
            : '残り候補数を表示します。このまま最初の質問を行うと、このゲームは「残り候補数の表示あり」でのプレイとして記録されます（最初の質問前であれば非表示に戻せます）。'
        }
        confirmLabel="表示する"
        dontAskAgainLabel="以降この確認を表示しない"
        onConfirm={dontAskAgain => {
          setShowCountConfirmOpen(false);
          applyShowCount(dontAskAgain);
        }}
        onCancel={() => setShowCountConfirmOpen(false)}
      />

      <ConfirmModal
        open={surrenderConfirmOpen}
        title="本当に降参しますか？"
        description="降参するとこのゲームは終了し、現在残っている候補漢字の一覧と詳細を確認できます。"
        confirmLabel="降参する"
        danger
        onConfirm={() => handleConfirmSurrender()}
        onCancel={() => setSurrenderConfirmOpen(false)}
      />

      <ConfirmModal
        open={newGameConfirmOpen}
        title="新しいゲームを始めますか？"
        description="現在プレイ中のゲームは保存されずにリセットされます。"
        confirmLabel="新規ゲームを始める"
        danger
        onConfirm={() => {
          setNewGameConfirmOpen(false);
          startFreshGame();
        }}
        onCancel={() => setNewGameConfirmOpen(false)}
      />
    </div>
  );
}
