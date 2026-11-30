import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { CourseModal } from './components/CourseModal';
import { DisplaySettingsModal } from './components/DisplaySettingsModal';
import { FreePracticeModal } from './components/FreePracticeModal';
import { GameHud } from './components/GameHud';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { generateQuestionForStage } from './game/algebraEngine';
import { reefAudio } from './game/audio';
import {
  loadBadgeProgressStats,
  loadUnlockedBadges,
  UNDERWATER_BADGES,
  type BadgeProgressStats,
} from './game/badges';
import {
  DEFAULT_DISPLAY_PREFS,
  applyDisplayPrefsToDocument,
  loadDisplayPrefs,
  saveDisplayPrefs,
  type DisplayPrefs,
} from './game/displayPrefs';
import {
  BOSS_REQUIRED_STREAK,
  loadUnlockedBossRewards,
} from './game/bosses';
import { ReefCanvasEngine } from './game/reefCanvasEngine';
import { MAX_HULL_HP, REEF_STAGES, TIME_ATTACK_DURATION_SEC } from './game/rules';
import type {
  BadgeId,
  BossId,
  DifficultyMode,
  FeedbackBanner,
  FreePracticeConfig,
  GameState,
  HudSnapshot,
  RunSnapshot,
} from './game/types';

function createInitialHud(): HudSnapshot {
  const q = generateQuestionForStage(0);
  return {
    stageIndex: 0,
    stageProgress: 0,
    stageTarget: REEF_STAGES[0].questionsToClear,
    score: 0,
    bestScore: 0,
    combo: 0,
    maxCombo: 0,
    hp: MAX_HULL_HP,
    maxHp: MAX_HULL_HP,
    totalAnswered: 0,
    totalCorrect: 0,
    elapsedSec: 0,
    question: q,
    choicesOrder: q.choices,
    lockedChoiceIndex: null,
    waveTimeRatio: 1,
    isFreePractice: false,
    freePracticeSkill: null,
    freePracticeGrade: null,
    isTimeAttack: false,
    timeAttackRemainingSec: TIME_ATTACK_DURATION_SEC,
    timeAttackDurationSec: TIME_ATTACK_DURATION_SEC,
    timeAttackBestCorrect: 0,
    activeBoss: null,
    bossStreak: 0,
    bossRequiredStreak: BOSS_REQUIRED_STREAK,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ReefCanvasEngine | null>(null);
  const feedbackTimeoutRef = useRef<number | null>(null);

  const [gameState, setGameState] = useState<GameState>('title');
  const [mode, setMode] = useState<DifficultyMode>('progressive');
  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud());
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);
  const [courseOpen, setCourseOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [freePracticeOpen, setFreePracticeOpen] = useState(false);
  const [freePracticeWasPlaying, setFreePracticeWasPlaying] = useState(false);
  const [displaySettingsOpen, setDisplaySettingsOpen] = useState(false);
  const [displaySettingsWasPlaying, setDisplaySettingsWasPlaying] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [displayPrefs, setDisplayPrefs] = useState<DisplayPrefs>(() => loadDisplayPrefs());
  const [freePracticeConfig, setFreePracticeConfig] = useState<FreePracticeConfig>({
    skill: 'simplification',
    grade: '5eme',
  });
  const [unlockedBadgeIds, setUnlockedBadgeIds] = useState<BadgeId[]>(() => loadUnlockedBadges());
  const [unlockedBossRewards, setUnlockedBossRewards] = useState<BossId[]>(() =>
    loadUnlockedBossRewards()
  );
  const [badgeStats, setBadgeStats] = useState<BadgeProgressStats>(() => loadBadgeProgressStats());
  const [timeAttackBestCorrect, setTimeAttackBestCorrect] = useState<number>(0);
  const [courseWasPlaying, setCourseWasPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sonarEnabled, setSonarEnabled] = useState<boolean>(() => reefAudio.isSonarEnabled());

  const modeRef = useRef<DifficultyMode>(mode);
  modeRef.current = mode;
  const freePracticeConfigRef = useRef<FreePracticeConfig>(freePracticeConfig);
  freePracticeConfigRef.current = freePracticeConfig;
  const isFreePracticeRef = useRef<boolean>(hud.isFreePractice);
  isFreePracticeRef.current = hud.isFreePractice;
  const isTimeAttackRef = useRef<boolean>(hud.isTimeAttack);
  isTimeAttackRef.current = hud.isTimeAttack;

  const showFeedback = useCallback((banner: FeedbackBanner) => {
    setFeedback(banner);
    if (feedbackTimeoutRef.current !== null) {
      window.clearTimeout(feedbackTimeoutRef.current);
    }
    const duration = banner.kind === 'wrong' ? 4800 : banner.kind === 'stageup' ? 4200 : 2800;
    feedbackTimeoutRef.current = window.setTimeout(() => {
      setFeedback((curr) => (curr?.id === banner.id ? null : curr));
    }, duration);
  }, []);

  // Mount Canvas2D simulation engine exactly once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ReefCanvasEngine(canvas, {
      onStateChange: (next) => {
        setGameState(next);
      },
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFeedback: (banner) => {
        showFeedback(banner);
      },
      onRunEnd: (snapshot) => {
        setRunSnapshot(snapshot);
        setUnlockedBadgeIds(snapshot.allUnlockedBadgeIds);
        setUnlockedBossRewards(snapshot.allUnlockedBossRewardIds);
        setBadgeStats(loadBadgeProgressStats());
        if (snapshot.timeAttackBestCorrect !== undefined) {
          setTimeAttackBestCorrect(snapshot.timeAttackBestCorrect);
        }
      },
    });

    engineRef.current = engine;
    setTimeAttackBestCorrect(engine.getTimeAttackBestCorrect());
    document.body.dataset.state = 'title';

    // Support ?autostart=1, ?autostart=timeattack, ?autostart=boss5, ?autostart=boss4
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart');
    if (autostart === '1') {
      engine.startNewGame('progressive');
    } else if (autostart === 'timeattack') {
      const durationParam = Number(params.get('duration'));
      const durationSec =
        Number.isFinite(durationParam) && durationParam >= 3 && durationParam <= 120
          ? durationParam
          : TIME_ATTACK_DURATION_SEC;
      engine.startTimeAttack('progressive', durationSec);
    } else if (autostart === 'boss5') {
      engine.startBossEncounter('boss_5eme');
    } else if (autostart === 'boss4') {
      engine.startBossEncounter('boss_4eme');
    }

    return () => {
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, [showFeedback]);

  const handleStart = useCallback((customStartStage?: number) => {
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(false);
    setDisplaySettingsOpen(false);
    setCourseWasPlaying(false);
    setFreePracticeWasPlaying(false);
    setDisplaySettingsWasPlaying(false);
    setFeedback(null);
    setRunSnapshot(null);
    engineRef.current?.startNewGame(modeRef.current, customStartStage);
  }, []);

  const handleStartTimeAttack = useCallback(() => {
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(false);
    setDisplaySettingsOpen(false);
    setCourseWasPlaying(false);
    setFreePracticeWasPlaying(false);
    setDisplaySettingsWasPlaying(false);
    setFeedback(null);
    setRunSnapshot(null);
    engineRef.current?.startTimeAttack(modeRef.current);
  }, []);

  const handleOpenDisplaySettings = useCallback(() => {
    if (engineRef.current?.getState() === 'playing') {
      setDisplaySettingsWasPlaying(true);
      engineRef.current.pause();
    } else {
      setDisplaySettingsWasPlaying(false);
    }
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(false);
    setDisplaySettingsOpen(true);
  }, []);

  const handleCloseDisplaySettings = useCallback(() => {
    setDisplaySettingsOpen(false);
    if (displaySettingsWasPlaying) {
      setDisplaySettingsWasPlaying(false);
      engineRef.current?.resume();
    }
  }, [displaySettingsWasPlaying]);

  const handleUpdateDisplayPrefs = useCallback((patch: Partial<DisplayPrefs>) => {
    setDisplayPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveDisplayPrefs(next);
      applyDisplayPrefsToDocument(next);
      engineRef.current?.setDisplayPrefs(next);
      return next;
    });
  }, []);

  const handleResetDisplayPrefs = useCallback(() => {
    const reset = { ...DEFAULT_DISPLAY_PREFS };
    setDisplayPrefs(reset);
    saveDisplayPrefs(reset);
    applyDisplayPrefsToDocument(reset);
    engineRef.current?.setDisplayPrefs(reset);
  }, []);

  const handleOpenFreePractice = useCallback(() => {
    if (engineRef.current?.getState() === 'playing') {
      setFreePracticeWasPlaying(true);
      engineRef.current.pause();
    } else {
      setFreePracticeWasPlaying(false);
    }
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(true);
  }, []);

  const handleCloseFreePractice = useCallback(() => {
    setFreePracticeOpen(false);
    if (freePracticeWasPlaying) {
      setFreePracticeWasPlaying(false);
      engineRef.current?.resume();
    }
  }, [freePracticeWasPlaying]);

  const handleStartFreePractice = useCallback((config: FreePracticeConfig) => {
    setFreePracticeConfig(config);
    setFreePracticeOpen(false);
    setFreePracticeWasPlaying(false);
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFeedback(null);
    setRunSnapshot(null);
    engineRef.current?.startFreePractice(config);
  }, []);

  const handleFinishFreePractice = useCallback(() => {
    setFreePracticeOpen(false);
    setFeedback(null);
    engineRef.current?.finishFreePractice();
  }, []);

  const handleSkipFreePractice = useCallback(() => {
    setFeedback(null);
    engineRef.current?.skipFreePracticeQuestion();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const handleRestart = useCallback(() => {
    setFeedback(null);
    setRunSnapshot(null);
    if (isFreePracticeRef.current) {
      engineRef.current?.startFreePractice(freePracticeConfigRef.current);
    } else if (isTimeAttackRef.current) {
      engineRef.current?.startTimeAttack(modeRef.current);
    } else {
      engineRef.current?.startNewGame(modeRef.current);
    }
  }, []);

  const handleReturnTitle = useCallback(() => {
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(false);
    setDisplaySettingsOpen(false);
    setFreePracticeWasPlaying(false);
    setDisplaySettingsWasPlaying(false);
    setFeedback(null);
    setRunSnapshot(null);
    setUnlockedBadgeIds(loadUnlockedBadges());
    setUnlockedBossRewards(loadUnlockedBossRewards());
    setBadgeStats(loadBadgeProgressStats());
    if (engineRef.current) {
      setTimeAttackBestCorrect(engineRef.current.getTimeAttackBestCorrect());
    }
    engineRef.current?.returnToTitle();
  }, []);

  useEffect(() => {
    applyDisplayPrefsToDocument(displayPrefs);
    engineRef.current?.setDisplayPrefs(displayPrefs);
  }, [displayPrefs]);

  useEffect(() => {
    engineRef.current?.setRenderPaused(
      courseOpen || achievementsOpen || freePracticeOpen || displaySettingsOpen || driveOpen
    );
  }, [courseOpen, achievementsOpen, freePracticeOpen, displaySettingsOpen, driveOpen]);

  const handleOpenDrive = useCallback(() => {
    setCourseOpen(false);
    setAchievementsOpen(false);
    setFreePracticeOpen(false);
    setDisplaySettingsOpen(false);
    setDriveOpen(true);
  }, []);

  const handleCloseDrive = useCallback(() => {
    setDriveOpen(false);
  }, []);

  const handleDriveProgressRestored = useCallback(() => {
    const nextPrefs = loadDisplayPrefs();
    setDisplayPrefs(nextPrefs);
    applyDisplayPrefsToDocument(nextPrefs);
    engineRef.current?.setDisplayPrefs(nextPrefs);
    setUnlockedBadgeIds(loadUnlockedBadges());
    setUnlockedBossRewards(loadUnlockedBossRewards());
    setBadgeStats(loadBadgeProgressStats());
    const storedBest = Number(window.localStorage.getItem('recif_litteral_best_score_v1') ?? 0);
    const storedTa = Number(window.localStorage.getItem('recif_litteral_time_attack_best_v1') ?? 0);
    if (Number.isFinite(storedBest) && storedBest >= 0) {
      setHud((prev) => ({ ...prev, bestScore: storedBest }));
    }
    if (Number.isFinite(storedTa) && storedTa >= 0) {
      setTimeAttackBestCorrect(storedTa);
    }
  }, []);

  const handleOpenAchievements = useCallback(() => {
    setUnlockedBadgeIds(loadUnlockedBadges());
    setUnlockedBossRewards(loadUnlockedBossRewards());
    setBadgeStats(loadBadgeProgressStats());
    setAchievementsOpen(true);
  }, []);

  const handleCloseAchievements = useCallback(() => {
    setAchievementsOpen(false);
  }, []);

  const handleOpenCourse = useCallback(() => {
    if (engineRef.current?.getState() === 'playing') {
      setCourseWasPlaying(true);
      engineRef.current.pause();
    } else {
      setCourseWasPlaying(false);
    }
    setCourseOpen(true);
  }, []);

  const handleCloseCourse = useCallback(() => {
    setCourseOpen(false);
    if (courseWasPlaying) {
      setCourseWasPlaying(false);
      engineRef.current?.resume();
    }
  }, [courseWasPlaying]);

  const handlePracticeStage = useCallback(
    (stageId: number) => {
      setCourseOpen(false);
      setCourseWasPlaying(false);
      setFeedback(null);
      setRunSnapshot(null);
      engineRef.current?.startNewGame('progressive', stageId);
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = reefAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleSonar = useCallback(() => {
    const nextSonar = reefAudio.toggleSonar();
    setSonarEnabled(nextSonar);
  }, []);

  const handleFireChoice = useCallback((idx: number) => {
    engineRef.current?.fireAtChoiceIndex(idx);
  }, []);

  // Global keyboard shortcuts for title start, pause, mute, course, restart
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (driveOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseDrive();
        }
        return;
      }

      if (displaySettingsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseDisplaySettings();
        }
        return;
      }

      if (freePracticeOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseFreePractice();
        }
        return;
      }

      if (achievementsOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseAchievements();
        }
        return;
      }

      if (courseOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseCourse();
        }
        return;
      }

      if (gameState === 'title') {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (gameState === 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handlePause();
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          handleToggleMute();
        } else if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          handleToggleSonar();
        } else if (e.key === 'c' || e.key === 'C') {
          e.preventDefault();
          handleOpenCourse();
        } else if (e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          handleOpenDisplaySettings();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleRestart();
        }
        return;
      }

      if (gameState === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handleResume();
        }
        return;
      }

      if (gameState === 'gameover') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleRestart();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    achievementsOpen,
    courseOpen,
    displaySettingsOpen,
    driveOpen,
    freePracticeOpen,
    gameState,
    handleCloseAchievements,
    handleCloseCourse,
    handleCloseDisplaySettings,
    handleCloseDrive,
    handleCloseFreePractice,
    handleOpenCourse,
    handleOpenDisplaySettings,
    handlePause,
    handleRestart,
    handleResume,
    handleStart,
    handleToggleMute,
    handleToggleSonar,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#04243A]">
      {/* Isolated Canvas2D viewport — mounted once, zero React reconciliation during 60Hz loop */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          data-testid="reef-canvas"
          aria-label="Aire de jeu sous-marine Récif Littéral"
          className="block w-full h-full touch-none"
        />
      </div>

      {/* Title Screen Overlay */}
      {gameState === 'title' &&
        !courseOpen &&
        !achievementsOpen &&
        !freePracticeOpen &&
        !displaySettingsOpen &&
        !driveOpen && (
          <TitleOverlay
            mode={mode}
            bestScore={hud.bestScore}
            timeAttackBestCorrect={timeAttackBestCorrect}
            unlockedBadgeCount={unlockedBadgeIds.length}
            totalBadgeCount={UNDERWATER_BADGES.length}
            unlockedBossRewards={unlockedBossRewards}
            sonarEnabled={sonarEnabled}
            onModeChange={setMode}
            onToggleSonar={handleToggleSonar}
            onStart={() => handleStart()}
            onStartTimeAttack={handleStartTimeAttack}
            onOpenFreePractice={handleOpenFreePractice}
            onOpenCourse={handleOpenCourse}
            onOpenAchievements={handleOpenAchievements}
            onOpenDisplaySettings={handleOpenDisplaySettings}
            onOpenDrive={handleOpenDrive}
          />
        )}

      {/* Active Gameplay HUD */}
      {(gameState === 'playing' || gameState === 'paused') && (
        <GameHud
          hud={hud}
          feedback={feedback}
          muted={muted}
          sonarEnabled={sonarEnabled}
          onFireChoice={handleFireChoice}
          onOpenCourse={handleOpenCourse}
          onOpenDisplaySettings={handleOpenDisplaySettings}
          onToggleMute={handleToggleMute}
          onToggleSonar={handleToggleSonar}
          onPause={handlePause}
          onRestart={handleRestart}
          onFinishFreePractice={handleFinishFreePractice}
          onChangeFreePractice={handleOpenFreePractice}
          onSkipFreePractice={handleSkipFreePractice}
        />
      )}

      {/* Pause / Victory / Game Over / Practice Summary Modal */}
      {!courseOpen &&
        !achievementsOpen &&
        !freePracticeOpen &&
        !displaySettingsOpen &&
        !driveOpen &&
        (gameState === 'paused' || gameState === 'gameover') && (
          <StatusModal
            gameState={gameState}
            runSnapshot={runSnapshot}
            isFreePractice={hud.isFreePractice}
            sonarEnabled={sonarEnabled}
            onToggleSonar={handleToggleSonar}
            onResume={handleResume}
            onRestart={handleRestart}
            onReturnTitle={handleReturnTitle}
            onOpenCourse={handleOpenCourse}
            onOpenDisplaySettings={handleOpenDisplaySettings}
            onOpenDrive={handleOpenDrive}
            onChangeFreePractice={handleOpenFreePractice}
            onFinishFreePractice={handleFinishFreePractice}
          />
        )}

      {/* Google Drive Cloud Backup & Pedagogical Export Modal */}
      {driveOpen && (
        <GoogleDriveModal
          lastRun={runSnapshot}
          onProgressRestored={handleDriveProgressRestored}
          onClose={handleCloseDrive}
        />
      )}

      {/* Display Settings Modal (font size & colors for calculations, results & cursive x) */}
      {displaySettingsOpen && (
        <DisplaySettingsModal
          prefs={displayPrefs}
          onChange={handleUpdateDisplayPrefs}
          onReset={handleResetDisplayPrefs}
          onClose={handleCloseDisplaySettings}
        />
      )}

      {/* Free Practice Configurator Modal */}
      {freePracticeOpen && (
        <FreePracticeModal
          initialConfig={freePracticeConfig}
          onStart={handleStartFreePractice}
          onClose={handleCloseFreePractice}
        />
      )}

      {/* Interactive 5ème & 4ème Course Modal */}
      {courseOpen && (
        <CourseModal
          initialStageId={hud.stageIndex}
          onClose={handleCloseCourse}
          onPracticeStage={handlePracticeStage}
        />
      )}

      {/* Dedicated Achievements (Succès) Modal */}
      {achievementsOpen && (
        <AchievementsModal
          unlockedIds={unlockedBadgeIds}
          unlockedBossRewards={unlockedBossRewards}
          stats={badgeStats}
          onClose={handleCloseAchievements}
          onStartPlay={() => handleStart()}
        />
      )}
    </div>
  );
}
