import { generateQuestionForSkill, generateQuestionForStage } from './algebraEngine';
import { reefAudio } from './audio';
import {
  computeResponseTimeStats,
  evaluateRunBadges,
  loadBadgeProgressStats,
  loadUnlockedBadges,
  saveBadgeProgressStats,
  saveUnlockedBadges,
  updateBadgeProgressStats,
} from './badges';
import { tokenizeMathExpression } from '../utils/mathText';
import {
  clampSubmarinePlaquePosition,
  computeCursiveXFontSize,
  loadDisplayPrefs,
  sanitizeDisplayPrefs,
  type DisplayPrefs,
} from './displayPrefs';
import {
  BOSS_REQUIRED_STREAK,
  applyBossCorrectAnswer,
  applyBossWrongAnswer,
  getBossAfterStage,
  getBossById,
  loadUnlockedBossRewards,
  saveUnlockedBossRewards,
  unlockBossReward,
} from './bosses';
import {
  MAX_HULL_HP,
  REEF_STAGES,
  TIME_ATTACK_DURATION_SEC,
  applyCorrectAnswer,
  applyFreePracticeCorrect,
  applyFreePracticeWrong,
  applyHazardHit,
  applyTimeAttackCorrect,
  applyTimeAttackWrong,
  applyWrongAnswer,
  computeAccuracyPercent,
  getStageRangeForMode,
  getStreakVisualConfig,
  tickTimeAttackRemaining,
  type ProgressState,
} from './rules';
import type {
  AlgebraQuestion,
  BossId,
  BossSpec,
  CreatureKind,
  DifficultyMode,
  FeedbackBanner,
  FreePracticeConfig,
  GameState,
  HudSnapshot,
  MissedItem,
  RunSnapshot,
} from './types';

interface CreatureActor {
  index: number;
  kind: CreatureKind;
  expression: string;
  isCorrect: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseY: number;
  phase: number;
  orbitAngle: number;
  orbitCenterX: number;
  orbitCenterY: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  pulseTimer: number;
  radius: number;
  facingLeft: boolean;
  hitFlash: number;
  state: 'alive' | 'ko_correct' | 'ko_wrong';
  koTimer: number;
  scaleX: number;
  scaleY: number;
  plaqueW: number;
  plaqueH: number;
  plaqueCenterY: number;
}

interface SonarProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetIndex: number;
  age: number;
}

interface HazardActor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  cycleTimer: number;
  state: 'calm' | 'telegraph' | 'active';
  warnedSound: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'bubble' | 'spark' | 'ring' | 'puff';
}

interface AmbientFish {
  x: number;
  y: number;
  speed: number;
  size: number;
  tint: string;
  depth: number;
}

interface SeaweedStrand {
  xRatio: number;
  height: number;
  segments: number;
  phase: number;
  color: string;
  thickness: number;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  title: string;
  subtitle: string;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onStateChange: (state: GameState) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFeedback: (banner: FeedbackBanner) => void;
  onRunEnd: (snapshot: RunSnapshot) => void;
}

const BEST_SCORE_STORAGE_KEY = 'recif_litteral_best_score_v1';
const TIME_ATTACK_BEST_STORAGE_KEY = 'recif_litteral_time_attack_best_v1';
const PARTICLE_POOL_SIZE = 160;
const CREATURE_KINDS: CreatureKind[] = ['clownfish', 'jellyfish', 'manta', 'puffer'];

export class ReefCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private resizeObserver: ResizeObserver | null = null;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private defeatDelayTimer = 0;
  private pendingDefeatSnapshot: RunSnapshot | null = null;
  private renderPaused = false;

  private cachedBackdropKey = '';
  private cachedOceanGrad: CanvasGradient | null = null;
  private cachedSandGrad: CanvasGradient | null = null;

  private gameState: GameState = 'title';
  private mode: DifficultyMode = 'progressive';
  private freePracticeConfig: FreePracticeConfig | null = null;
  private timeAttackActive = false;
  private timeAttackBaseMode: 'progressive' | '5eme' | '4eme' = 'progressive';
  private timeAttackDurationSec = TIME_ATTACK_DURATION_SEC;
  private timeAttackRemainingSec = TIME_ATTACK_DURATION_SEC;
  private timeAttackBestCorrect = 0;
  private displayPrefs: DisplayPrefs = loadDisplayPrefs();
  private bestScore = 0;
  private feedbackCounter = 0;

  private progress: ProgressState = {
    stageIndex: 0,
    endStageIndex: 5,
    stageProgress: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hp: MAX_HULL_HP,
    totalAnswered: 0,
    totalCorrect: 0,
  };

  private elapsedSec = 0;
  private waveTimer = 0;
  private waveElapsedSec = 0;
  private waveSpawnGrace = 0;
  private nextWaveDelay = 0;
  private currentQuestion: AlgebraQuestion = generateQuestionForStage(0);
  private correctResponseTimes: number[] = [];
  private missedItems: MissedItem[] = [];

  // Submarine player
  private sub = {
    x: 320,
    y: 360,
    vx: 0,
    vy: 0,
    facingRight: true,
    tilt: 0,
    propellerAngle: 0,
    scaleX: 1,
    scaleY: 1,
    invulnTimer: 0,
    hurtFlash: 0,
    fireCooldown: 0,
    bubbleTimer: 0,
  };

  // Input state
  private keysHeld = new Set<string>();
  private pointerX = 0;
  private pointerY = 0;
  private pointerActive = false;
  private hoveredChoiceIndex: number | null = null;

  // Entities
  private creatures: CreatureActor[] = [];
  private hazards: HazardActor[] = [];
  private projectile: SonarProjectile = {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetIndex: -1,
    age: 0,
  };

  // Zero-GC particle ring buffer
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Streak bubble-chain & floating multiplier callouts + ambient sonar timer
  private floatingCallouts: FloatingCallout[] = [];
  private streakPulseTimer = 0;
  private streakBubbleTimer = 0;
  private ambientSonarTimer = 2.6;

  // Progressive Boss encounter state
  private activeBoss: BossSpec | null = null;
  private bossStreak = 0;
  private bossQuestionCounter = 0;
  private bossHitFlash = 0;
  private bossLungeTimer = 0;
  private bossBeamTimer = 0;
  private bossBeamFromX = 0;
  private bossBeamFromY = 0;
  private bossPosX = 960;
  private bossPosY = 310;
  private defeatedBossIdsThisRun: BossId[] = [];
  private newlyUnlockedBossRewardIds: BossId[] = [];
  private unlockedBossRewardIds: BossId[] = loadUnlockedBossRewards();

  // Ambient reef props
  private ambientFish: AmbientFish[] = [];
  private seaweeds: SeaweedStrand[] = [];
  private hudSyncAccumulator = 0;

  // Bound event listeners
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleVisibilityBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Impossible d’initialiser le contexte Canvas 2D.');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.bestScore = this.loadBestScore();
    this.timeAttackBestCorrect = this.loadTimeAttackBest();

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        alpha: 1,
        life: 0,
        maxLife: 1,
        color: '#E0F2FE',
        kind: 'bubble',
      });
    }

    this.initAmbientScenery();
    this.updateCanvasSize();
    this.sub.x = this.width * 0.68;
    this.sub.y = this.height * 0.52;
    this.spawnTitleCreatures();

    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = this.clearInputs.bind(this);
    this.handleVisibilityBound = () => {
      if (document.hidden) this.clearInputs();
    };
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);

    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);
    this.canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.addEventListener('pointerdown', this.handlePointerDownBound);

    this.resizeObserver = new ResizeObserver(() => {
      this.updateCanvasSize();
    });
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.startLoop();
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);
    this.canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.resizeObserver?.disconnect();
  }

  private loadBestScore(): number {
    try {
      const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(score: number): void {
    if (score > this.bestScore) {
      this.bestScore = score;
      try {
        window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
      } catch {
        // ignore storage restrictions
      }
    }
  }

  private loadTimeAttackBest(): number {
    try {
      const raw = window.localStorage.getItem(TIME_ATTACK_BEST_STORAGE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveTimeAttackBest(correctCount: number): void {
    if (correctCount > this.timeAttackBestCorrect) {
      this.timeAttackBestCorrect = correctCount;
      try {
        window.localStorage.setItem(TIME_ATTACK_BEST_STORAGE_KEY, String(correctCount));
      } catch {
        // ignore storage restrictions
      }
    }
  }

  public getTimeAttackBestCorrect(): number {
    return this.timeAttackBestCorrect;
  }

  public setDisplayPrefs(prefs: DisplayPrefs): void {
    this.displayPrefs = sanitizeDisplayPrefs(prefs);
    this.render();
  }

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(320, Math.round(rect.height || window.innerHeight));
    this.dpr = w * h > 950000 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cachedBackdropKey = '';
    this.render();
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * this.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * this.height,
    };
  }

  private initAmbientScenery(): void {
    this.seaweeds = [
      { xRatio: 0.06, height: 150, segments: 6, phase: 0.2, color: '#0D7A6E', thickness: 11 },
      { xRatio: 0.12, height: 110, segments: 5, phase: 1.4, color: '#149A83', thickness: 9 },
      { xRatio: 0.24, height: 95, segments: 4, phase: 2.2, color: '#0F6B72', thickness: 8 },
      { xRatio: 0.42, height: 130, segments: 5, phase: 0.8, color: '#0B6E68', thickness: 10 },
      { xRatio: 0.67, height: 140, segments: 6, phase: 1.9, color: '#118477', thickness: 10 },
      { xRatio: 0.81, height: 120, segments: 5, phase: 3.1, color: '#0C6569', thickness: 9 },
      { xRatio: 0.92, height: 165, segments: 6, phase: 0.5, color: '#138D7D', thickness: 12 },
    ];

    this.ambientFish = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 137) % 1200) + 40,
      y: 90 + ((i * 73) % 420),
      speed: 18 + (i % 4) * 9,
      size: 6 + (i % 3) * 3,
      tint: i % 2 === 0 ? 'rgba(186, 230, 253, 0.22)' : 'rgba(110, 231, 183, 0.18)',
      depth: 0.4 + (i % 3) * 0.25,
    }));
  }

  private spawnTitleCreatures(): void {
    const sample = generateQuestionForStage(0);
    this.currentQuestion = sample;
    this.creatures = CREATURE_KINDS.map((kind, idx) => ({
      index: idx,
      kind,
      expression: sample.choices[idx],
      isCorrect: idx === sample.correctIndex,
      x: this.width * (0.52 + idx * 0.11),
      y: this.height * (0.25 + (idx % 2) * 0.32),
      vx: -30,
      vy: 0,
      baseY: this.height * (0.28 + idx * 0.14),
      phase: idx * 1.4,
      orbitAngle: idx * 1.5,
      orbitCenterX: this.width * 0.72,
      orbitCenterY: this.height * 0.48,
      orbitRadiusX: 110 + idx * 16,
      orbitRadiusY: 65 + idx * 10,
      pulseTimer: idx * 0.5,
      radius: 34,
      facingLeft: true,
      hitFlash: 0,
      state: 'alive',
      koTimer: 0,
      scaleX: 1,
      scaleY: 1,
      plaqueW: 110,
      plaqueH: 40,
      plaqueCenterY: -50,
    }));
  }

  public getState(): GameState {
    return this.gameState;
  }

  public setRenderPaused(paused: boolean): void {
    this.renderPaused = paused;
    if (!paused) {
      this.lastTimestamp = performance.now();
      this.ensureLoopRunning();
    } else {
      this.render();
      this.stopLoop();
    }
  }

  public setState(next: GameState): void {
    this.gameState = next;
    document.body.dataset.state = next;
    if (next !== 'playing') {
      this.clearInputs();
    }
    this.callbacks.onStateChange(next);
    if (next === 'paused' || next === 'gameover') {
      this.render();
      this.stopLoop();
    } else if (!this.renderPaused) {
      this.lastTimestamp = performance.now();
      this.ensureLoopRunning();
    }
  }

  public startNewGame(mode: DifficultyMode, customStartStage?: number): void {
    this.mode = mode === 'free' || mode === 'time_attack' ? 'progressive' : mode;
    this.freePracticeConfig = null;
    this.timeAttackActive = false;
    const { startStage, endStage } = getStageRangeForMode(this.mode, customStartStage);

    this.progress = {
      stageIndex: startStage,
      endStageIndex: endStage,
      stageProgress: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      hp: MAX_HULL_HP,
      totalAnswered: 0,
      totalCorrect: 0,
    };

    this.elapsedSec = 0;
    this.waveElapsedSec = 0;
    this.correctResponseTimes = [];
    this.missedItems = [];
    this.defeatDelayTimer = 0;
    this.pendingDefeatSnapshot = null;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.nextWaveDelay = 0;
    this.projectile.active = false;
    this.hoveredChoiceIndex = null;
    this.floatingCallouts = [];
    this.streakPulseTimer = 0;
    this.streakBubbleTimer = 0;
    this.ambientSonarTimer = 2.6;
    this.activeBoss = null;
    this.bossStreak = 0;
    this.bossQuestionCounter = 0;
    this.bossHitFlash = 0;
    this.bossLungeTimer = 0;
    this.bossBeamTimer = 0;
    this.defeatedBossIdsThisRun = [];
    this.newlyUnlockedBossRewardIds = [];
    this.unlockedBossRewardIds = loadUnlockedBossRewards();

    // Position submersible cleanly on an open left clearing with space underneath for the calculation
    this.sub.x = Math.max(120, this.width * 0.19);
    this.sub.y = this.height * 0.45;
    this.sub.vx = 0;
    this.sub.vy = 0;
    this.sub.facingRight = true;
    this.sub.tilt = 0;
    this.sub.invulnTimer = 0.8;
    this.sub.hurtFlash = 0;
    this.sub.scaleX = 1;
    this.sub.scaleY = 1;

    this.clearInputs();
    this.spawnWaveForCurrentStage();
    this.spawnHazardsForCurrentStage();
    this.setState('playing');
    this.emitHudSnapshot();
  }

  public startFreePractice(config: FreePracticeConfig): void {
    this.mode = 'free';
    this.freePracticeConfig = { ...config };
    this.timeAttackActive = false;

    const backdropStage =
      config.skill === 'simplification'
        ? 0
        : config.skill === 'reduction'
          ? 1
          : config.grade === '4eme'
            ? 3
            : 2;

    this.progress = {
      stageIndex: backdropStage,
      endStageIndex: backdropStage,
      stageProgress: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      hp: MAX_HULL_HP,
      totalAnswered: 0,
      totalCorrect: 0,
    };

    this.elapsedSec = 0;
    this.waveElapsedSec = 0;
    this.correctResponseTimes = [];
    this.missedItems = [];
    this.defeatDelayTimer = 0;
    this.pendingDefeatSnapshot = null;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.nextWaveDelay = 0;
    this.projectile.active = false;
    this.hoveredChoiceIndex = null;
    this.hazards = [];
    this.floatingCallouts = [];
    this.streakPulseTimer = 0;
    this.streakBubbleTimer = 0;
    this.ambientSonarTimer = 2.6;
    this.activeBoss = null;
    this.bossStreak = 0;
    this.bossHitFlash = 0;
    this.bossLungeTimer = 0;
    this.bossBeamTimer = 0;
    this.defeatedBossIdsThisRun = [];
    this.newlyUnlockedBossRewardIds = [];
    this.unlockedBossRewardIds = loadUnlockedBossRewards();

    this.sub.x = Math.max(120, this.width * 0.19);
    this.sub.y = this.height * 0.45;
    this.sub.vx = 0;
    this.sub.vy = 0;
    this.sub.facingRight = true;
    this.sub.tilt = 0;
    this.sub.invulnTimer = 0.8;
    this.sub.hurtFlash = 0;
    this.sub.scaleX = 1;
    this.sub.scaleY = 1;

    this.clearInputs();
    this.spawnWaveForCurrentStage();
    this.setState('playing');
    this.emitHudSnapshot();
  }

  public finishFreePractice(): void {
    if (!this.freePracticeConfig) return;
    if (this.gameState !== 'playing' && this.gameState !== 'paused') return;
    const snap = this.buildRunSnapshot('practice_complete');
    this.setState('gameover');
    this.callbacks.onRunEnd(snap);
  }

  public skipFreePracticeQuestion(): void {
    if (!this.freePracticeConfig || this.gameState !== 'playing') return;
    this.nextWaveDelay = 0;
    this.spawnWaveForCurrentStage();
  }

  public pause(): void {
    if (this.gameState === 'playing') {
      this.setState('paused');
    }
  }

  public resume(): void {
    if (this.gameState === 'paused') {
      this.clearInputs();
      this.setState('playing');
    }
  }

  public startTimeAttack(
    baseMode: DifficultyMode,
    durationSec: number = TIME_ATTACK_DURATION_SEC
  ): void {
    const normalizedBase: 'progressive' | '5eme' | '4eme' =
      baseMode === '5eme' || baseMode === '4eme' ? baseMode : 'progressive';
    const safeDuration = Math.max(3, Math.round(durationSec));
    const { startStage, endStage } = getStageRangeForMode(normalizedBase);

    this.mode = 'time_attack';
    this.freePracticeConfig = null;
    this.timeAttackActive = true;
    this.timeAttackBaseMode = normalizedBase;
    this.timeAttackDurationSec = safeDuration;
    this.timeAttackRemainingSec = safeDuration;

    this.progress = {
      stageIndex: startStage,
      endStageIndex: endStage,
      stageProgress: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      hp: MAX_HULL_HP,
      totalAnswered: 0,
      totalCorrect: 0,
    };

    this.elapsedSec = 0;
    this.waveElapsedSec = 0;
    this.correctResponseTimes = [];
    this.missedItems = [];
    this.defeatDelayTimer = 0;
    this.pendingDefeatSnapshot = null;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.nextWaveDelay = 0;
    this.projectile.active = false;
    this.hoveredChoiceIndex = null;
    this.hazards = [];
    this.hudSyncAccumulator = 0;
    this.floatingCallouts = [];
    this.streakPulseTimer = 0;
    this.streakBubbleTimer = 0;
    this.ambientSonarTimer = 2.6;
    this.activeBoss = null;
    this.bossStreak = 0;
    this.bossHitFlash = 0;
    this.bossLungeTimer = 0;
    this.bossBeamTimer = 0;
    this.defeatedBossIdsThisRun = [];
    this.newlyUnlockedBossRewardIds = [];
    this.unlockedBossRewardIds = loadUnlockedBossRewards();

    this.sub.x = Math.max(120, this.width * 0.19);
    this.sub.y = this.height * 0.45;
    this.sub.vx = 0;
    this.sub.vy = 0;
    this.sub.facingRight = true;
    this.sub.tilt = 0;
    this.sub.invulnTimer = 0.8;
    this.sub.hurtFlash = 0;
    this.sub.scaleX = 1;
    this.sub.scaleY = 1;

    this.clearInputs();
    this.spawnWaveForCurrentStage();
    this.setState('playing');
    this.emitHudSnapshot();
  }

  public startBossEncounter(bossId: BossId): void {
    const boss = getBossById(bossId);
    this.mode = 'progressive';
    this.freePracticeConfig = null;
    this.timeAttackActive = false;

    this.progress = {
      stageIndex: boss.afterStageIndex,
      endStageIndex: REEF_STAGES.length - 1,
      stageProgress: REEF_STAGES[boss.afterStageIndex].questionsToClear,
      score: 0,
      combo: 0,
      maxCombo: 0,
      hp: MAX_HULL_HP,
      totalAnswered: 0,
      totalCorrect: 0,
    };

    this.elapsedSec = 0;
    this.waveElapsedSec = 0;
    this.correctResponseTimes = [];
    this.missedItems = [];
    this.defeatDelayTimer = 0;
    this.pendingDefeatSnapshot = null;
    this.hitstopTimer = 0;
    this.shakeTrauma = 0;
    this.nextWaveDelay = 0;
    this.projectile.active = false;
    this.hoveredChoiceIndex = null;
    this.hazards = [];
    this.floatingCallouts = [];
    this.streakPulseTimer = 0;
    this.streakBubbleTimer = 0;
    this.ambientSonarTimer = 2.6;
    this.defeatedBossIdsThisRun = [];
    this.newlyUnlockedBossRewardIds = [];
    this.unlockedBossRewardIds = loadUnlockedBossRewards();

    this.sub.x = Math.max(120, this.width * 0.19);
    this.sub.y = this.height * 0.45;
    this.sub.vx = 0;
    this.sub.vy = 0;
    this.sub.facingRight = true;
    this.sub.tilt = 0;
    this.sub.invulnTimer = 0.8;
    this.sub.hurtFlash = 0;
    this.sub.scaleX = 1;
    this.sub.scaleY = 1;

    this.clearInputs();
    this.enterBossPhase(boss);
    this.setState('playing');
    this.emitHudSnapshot();
  }

  private enterBossPhase(boss: BossSpec): void {
    this.activeBoss = boss;
    this.bossStreak = 0;
    this.bossQuestionCounter = 0;
    this.bossHitFlash = 0;
    this.bossLungeTimer = 0;
    this.bossBeamTimer = 0;
    this.bossPosX = this.width * 0.84;
    this.bossPosY = this.height * 0.43;
    this.hazards = [];
    this.progress = {
      ...this.progress,
      hp: MAX_HULL_HP,
    };
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.32);
    reefAudio.playBossIntro();
    this.emitFeedback(
      'stageup',
      `ALERTE BOSS : ${boss.name} (${boss.grade})`,
      `Enchaîne ${boss.requiredStreak} bonnes réponses sans erreur pour débloquer : ${boss.rewardName} !`,
      `Objectif : 0/${boss.requiredStreak} sans faute`
    );
    this.spawnWaveForCurrentStage();
  }

  public returnToTitle(): void {
    this.defeatDelayTimer = 0;
    this.pendingDefeatSnapshot = null;
    this.freePracticeConfig = null;
    this.timeAttackActive = false;
    this.activeBoss = null;
    this.bossStreak = 0;
    this.floatingCallouts = [];
    this.projectile.active = false;
    this.hazards = [];
    this.unlockedBossRewardIds = loadUnlockedBossRewards();
    this.sub.x = this.width * 0.68;
    this.sub.y = this.height * 0.52;
    this.sub.vx = 0;
    this.sub.vy = 0;
    this.spawnTitleCreatures();
    this.setState('title');
  }

  public fireAtChoiceIndex(choiceIndex: number): void {
    if (this.gameState !== 'playing' || this.defeatDelayTimer > 0 || this.nextWaveDelay > 0) return;
    if (this.sub.fireCooldown > 0) return;
    const target = this.creatures[choiceIndex];
    if (!target || target.state !== 'alive') return;

    this.sub.fireCooldown = 0.16;
    this.sub.scaleX = 0.86;
    this.sub.scaleY = 1.15;
    this.sub.facingRight = target.x >= this.sub.x;

    const muzzleX = this.sub.x + (this.sub.facingRight ? 38 : -38);
    const muzzleY = this.sub.y;
    const dx = target.x - muzzleX;
    const dy = target.y - muzzleY;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 1900;

    this.projectile = {
      active: true,
      x: muzzleX,
      y: muzzleY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      targetIndex: choiceIndex,
      age: 0,
    };

    reefAudio.playSonarPing();
    this.spawnBurst(muzzleX, muzzleY, 6, '#38BDF8', 'bubble');
  }

  public setVirtualDirection(dir: 'up' | 'down' | 'left' | 'right', active: boolean): void {
    const keyMap = {
      up: 'ArrowUp',
      down: 'ArrowDown',
      left: 'ArrowLeft',
      right: 'ArrowRight',
    };
    if (active) {
      this.keysHeld.add(keyMap[dir]);
    } else {
      this.keysHeld.delete(keyMap[dir]);
    }
  }

  private clearInputs(): void {
    this.keysHeld.clear();
    this.pointerActive = false;
  }

  private spawnWaveForCurrentStage(): void {
    const stage = REEF_STAGES[this.progress.stageIndex];
    const isFree = this.freePracticeConfig !== null;
    if (this.freePracticeConfig) {
      this.currentQuestion = generateQuestionForSkill(
        this.freePracticeConfig.skill,
        this.freePracticeConfig.grade
      );
    } else if (this.activeBoss) {
      const pool = this.activeBoss.questionStagePool;
      const pickedStageId = pool[this.bossQuestionCounter % pool.length];
      this.bossQuestionCounter += 1;
      this.currentQuestion = generateQuestionForStage(pickedStageId);
    } else {
      this.currentQuestion = generateQuestionForStage(stage.id);
    }
    this.waveTimer = this.activeBoss ? Math.max(30, stage.waveTimeoutSec - 4) : stage.waveTimeoutSec;
    this.waveElapsedSec = 0;
    this.waveSpawnGrace = 0.8;
    this.projectile.active = false;

    const safeTop = Math.max(145, this.height * 0.23);
    const safeBottom = Math.min(this.height - 135, this.height * 0.8);
    const bandHeight = Math.max(120, safeBottom - safeTop);
    const laneSpacing = bandHeight / 4;

    const isNarrow = this.width < 680;
    const minX = isNarrow ? this.width * 0.24 : this.width * 0.36;
    const maxX = this.activeBoss ? this.width * 0.77 : this.width * 0.86;
    const spanX = Math.max(120, maxX - minX);
    const speedFactor = isFree ? 0.66 : this.timeAttackActive ? 0.86 : this.activeBoss ? 0.94 : 1;

    this.creatures = this.currentQuestion.choices.map((expr, idx) => {
      const kind = CREATURE_KINDS[idx % CREATURE_KINDS.length];
      const laneY = safeTop + laneSpacing * (idx + 0.5);
      const startX = minX + ((idx * 0.28 + 0.14) % 0.85) * spanX;
      const dir = idx % 2 === 0 ? -1 : 1;

      return {
        index: idx,
        kind,
        expression: expr,
        isCorrect: idx === this.currentQuestion.correctIndex,
        x: startX,
        y: laneY,
        vx: dir * (stage.baseSpeed + idx * 5) * speedFactor,
        vy: 0,
        baseY: laneY,
        phase: idx * 1.57,
        orbitAngle: idx * 1.4,
        orbitCenterX: minX + spanX * (0.35 + (idx % 2) * 0.3),
        orbitCenterY: laneY,
        orbitRadiusX: Math.min(130, spanX * 0.26),
        orbitRadiusY: Math.min(36, laneSpacing * 0.45),
        pulseTimer: idx * 0.6,
        radius: 34,
        facingLeft: dir < 0,
        hitFlash: 0,
        state: 'alive',
        koTimer: 0,
        scaleX: 1,
        scaleY: 1,
        plaqueW: 110,
        plaqueH: 40,
        plaqueCenterY: -50,
      };
    });

    this.emitHudSnapshot();
  }

  private spawnHazardsForCurrentStage(): void {
    if (this.freePracticeConfig || this.timeAttackActive) {
      this.hazards = [];
      return;
    }
    const stage = REEF_STAGES[this.progress.stageIndex];
    this.hazards = [];
    for (let i = 0; i < stage.hazardCount; i++) {
      this.hazards.push({
        x: this.width * (0.58 + i * 0.22),
        y: this.height * (0.34 + i * 0.32),
        vx: (i % 2 === 0 ? -1 : 1) * (34 + stage.id * 4),
        vy: (i % 2 === 0 ? 1 : -1) * 20,
        radius: 22,
        cycleTimer: i * 1.7,
        state: 'calm',
        warnedSound: false,
      });
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Do not hijack typing if an input is focused
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (this.gameState === 'playing') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keysHeld.add(e.code);

      if (e.repeat) return;

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        this.fireAtChoiceIndex(parseInt(e.key, 10) - 1);
        return;
      }

      if (e.code === 'Space') {
        this.fireAtBestTarget();
        return;
      }
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysHeld.delete(e.code);
  }

  private onPointerMove(e: PointerEvent): void {
    const pos = this.screenToWorld(e.clientX, e.clientY);
    this.pointerX = pos.x;
    this.pointerY = pos.y;
    this.pointerActive = true;

    if (this.gameState === 'playing') {
      let found: number | null = null;
      for (const c of this.creatures) {
        if (c.state !== 'alive') continue;
        const hitBody = Math.hypot(pos.x - c.x, pos.y - c.y) <= c.radius + 26;
        const hitPlaque =
          Math.abs(pos.x - c.x) <= Math.max(78, c.plaqueW / 2 + 8) &&
          Math.abs(pos.y - (c.y + c.plaqueCenterY)) <= Math.max(24, c.plaqueH / 2 + 8);
        if (hitBody || hitPlaque) {
          found = c.index;
          break;
        }
      }
      this.hoveredChoiceIndex = found;
      this.canvas.style.cursor = found !== null ? 'pointer' : 'crosshair';
    } else {
      this.hoveredChoiceIndex = null;
      this.canvas.style.cursor = 'default';
    }
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.gameState !== 'playing') return;
    const pos = this.screenToWorld(e.clientX, e.clientY);
    this.pointerX = pos.x;
    this.pointerY = pos.y;

    // Check if user clicked directly on any creature or its expression plaque
    for (const c of this.creatures) {
      if (c.state !== 'alive') continue;
      const hitBody = Math.hypot(pos.x - c.x, pos.y - c.y) <= c.radius + 32;
      const hitPlaque =
        Math.abs(pos.x - c.x) <= Math.max(84, c.plaqueW / 2 + 12) &&
        Math.abs(pos.y - (c.y + c.plaqueCenterY)) <= Math.max(28, c.plaqueH / 2 + 10);
      if (hitBody || hitPlaque) {
        this.fireAtChoiceIndex(c.index);
        return;
      }
    }

    // Otherwise fire toward the creature closest to the click
    let nearestIdx = -1;
    let bestDist = Infinity;
    for (const c of this.creatures) {
      if (c.state !== 'alive') continue;
      const d = Math.hypot(pos.x - c.x, pos.y - c.y);
      if (d < bestDist) {
        bestDist = d;
        nearestIdx = c.index;
      }
    }
    if (nearestIdx >= 0 && bestDist < 220) {
      this.fireAtChoiceIndex(nearestIdx);
    } else {
      // Gently steer sub toward clicked reef spot
      const dx = pos.x - this.sub.x;
      const dy = pos.y - this.sub.y;
      const d = Math.hypot(dx, dy) || 1;
      this.sub.vx += (dx / d) * 190;
      this.sub.vy += (dy / d) * 190;
    }
  }

  private fireAtBestTarget(): void {
    if (this.hoveredChoiceIndex !== null && this.creatures[this.hoveredChoiceIndex]?.state === 'alive') {
      this.fireAtChoiceIndex(this.hoveredChoiceIndex);
      return;
    }
    // Prefer closest alive creature in front of the sub, or overall closest
    let bestIdx = -1;
    let bestScore = Infinity;
    for (const c of this.creatures) {
      if (c.state !== 'alive') continue;
      const dx = c.x - this.sub.x;
      const dy = c.y - this.sub.y;
      const dist = Math.hypot(dx, dy);
      const inFront = this.sub.facingRight ? dx >= -20 : dx <= 20;
      const weighted = inFront ? dist : dist * 1.45;
      if (weighted < bestScore) {
        bestScore = weighted;
        bestIdx = c.index;
      }
    }
    if (bestIdx >= 0) {
      this.fireAtChoiceIndex(bestIdx);
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    kind: Particle['kind']
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.alpha = 1;
    p.life = 0;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = kind;
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    kind: Particle['kind'] = 'spark'
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 55 + Math.random() * 165;
      this.spawnParticle(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - (kind === 'bubble' ? 35 : 0),
        kind === 'ring' ? 14 : 3 + Math.random() * 5,
        0.45 + Math.random() * 0.45,
        color,
        kind
      );
    }
  }

  private emitFeedback(
    kind: FeedbackBanner['kind'],
    title: string,
    detail: string,
    formula?: string
  ): void {
    this.feedbackCounter += 1;
    this.callbacks.onFeedback({
      id: this.feedbackCounter,
      kind,
      title,
      detail,
      formula,
    });
  }

  private buildRunSnapshot(
    outcome: 'victory' | 'defeat' | 'practice_complete' | 'time_up'
  ): RunSnapshot {
    const stage = REEF_STAGES[this.progress.stageIndex];
    const isFree = this.freePracticeConfig !== null;
    const isTimeAttack = this.timeAttackActive;
    if (!isFree) {
      this.saveBestScore(this.progress.score);
    }
    if (isTimeAttack) {
      this.saveTimeAttackBest(this.progress.totalCorrect);
    }
    const accuracyPercent = computeAccuracyPercent(
      this.progress.totalCorrect,
      this.progress.totalAnswered
    );
    const { averageResponseSec, fastestResponseSec } = computeResponseTimeStats(
      this.correctResponseTimes
    );
    const prevUnlocked = loadUnlockedBadges();

    let earnedThisRunBadgeIds = [] as RunSnapshot['earnedThisRunBadgeIds'];
    let newlyUnlockedBadgeIds = [] as RunSnapshot['newlyUnlockedBadgeIds'];
    let allUnlockedBadgeIds = prevUnlocked;

    if (!isFree) {
      const evalMetrics = {
        totalAnswered: this.progress.totalAnswered,
        totalCorrect: this.progress.totalCorrect,
        accuracyPercent,
        averageResponseSec,
        fastestResponseSec,
      };
      const badgeEval = evaluateRunBadges(evalMetrics, prevUnlocked);
      saveUnlockedBadges(badgeEval.allUnlocked);
      const updatedStats = updateBadgeProgressStats(loadBadgeProgressStats(), evalMetrics);
      saveBadgeProgressStats(updatedStats);
      earnedThisRunBadgeIds = badgeEval.earnedThisRun;
      newlyUnlockedBadgeIds = badgeEval.newlyUnlocked;
      allUnlockedBadgeIds = badgeEval.allUnlocked;
    }

    return {
      outcome,
      mode: this.mode,
      isFreePractice: isFree,
      isTimeAttack,
      timeAttackDurationSec: isTimeAttack ? this.timeAttackDurationSec : undefined,
      timeAttackBestCorrect: isTimeAttack ? this.timeAttackBestCorrect : undefined,
      freePracticeSkill: this.freePracticeConfig?.skill,
      freePracticeGrade: this.freePracticeConfig?.grade,
      score: this.progress.score,
      bestScore: this.bestScore,
      maxCombo: this.progress.maxCombo,
      stageReachedIndex: this.progress.stageIndex,
      stageReachedName: stage.name,
      stageReachedGrade: stage.grade,
      totalAnswered: this.progress.totalAnswered,
      totalCorrect: this.progress.totalCorrect,
      accuracyPercent,
      elapsedSec: Math.round(this.elapsedSec),
      averageResponseSec,
      fastestResponseSec,
      earnedThisRunBadgeIds,
      newlyUnlockedBadgeIds,
      allUnlockedBadgeIds,
      defeatedBossIdsThisRun: [...this.defeatedBossIdsThisRun],
      newlyUnlockedBossRewardIds: [...this.newlyUnlockedBossRewardIds],
      allUnlockedBossRewardIds: [...this.unlockedBossRewardIds],
      missedItems: this.missedItems.slice(-6),
    };
  }

  private triggerStreakEffect(pointsAwarded: number, isFree: boolean): void {
    const combo = this.progress.combo;
    if (combo < 2) return;
    const cfg = getStreakVisualConfig(combo);
    this.streakPulseTimer = 0.58;

    // Spawn a celebratory spiral burst of colored bubbles around the submarine
    const tailOffset = this.sub.facingRight ? -24 : 24;
    for (let i = 0; i < cfg.burstCount; i++) {
      const frac = i / Math.max(1, cfg.burstCount);
      const angle = frac * Math.PI * 2;
      const spreadX = Math.cos(angle) * (24 + Math.random() * 26);
      const riseY = -42 - frac * 55 - Math.random() * 28;
      this.spawnParticle(
        this.sub.x + tailOffset * 0.5 + (Math.random() - 0.5) * 32,
        this.sub.y - 6 + (Math.random() - 0.5) * 18,
        spreadX,
        riseY,
        3.5 + Math.random() * 4.5,
        1.05 + Math.random() * 0.45,
        i % 2 === 0 ? cfg.bubbleColor : '#E0F2FE',
        'bubble'
      );
    }

    this.floatingCallouts.push({
      x: this.sub.x + (this.sub.facingRight ? -8 : 8),
      y: this.sub.y - 58,
      vy: -44,
      title: isFree ? `SÉRIE ×${combo} !` : `${cfg.label}  +${pointsAwarded} pts`,
      subtitle: `${combo} de suite !`,
      color: cfg.ringColor,
      accent: cfg.bubbleColor,
      life: 0,
      maxLife: 1.45,
    });
    if (this.floatingCallouts.length > 5) {
      this.floatingCallouts.shift();
    }
  }

  private resolveCreatureHit(creature: CreatureActor): void {
    if (creature.state !== 'alive' || this.defeatDelayTimer > 0) return;

    const stage = REEF_STAGES[this.progress.stageIndex];
    const isFree = this.freePracticeConfig !== null;
    const isTimeAttack = this.timeAttackActive;

    if (creature.isCorrect) {
      creature.state = 'ko_correct';
      creature.koTimer = 0.42;
      creature.hitFlash = 0.08;
      this.hitstopTimer = isTimeAttack ? 0.03 : 0.05;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.22);
      this.correctResponseTimes.push(Math.max(0.2, this.waveElapsedSec));

      this.spawnBurst(creature.x, creature.y, 18, '#34D399', 'spark');
      this.spawnParticle(creature.x, creature.y, 0, 0, 18, 0.42, '#6EE7B7', 'ring');

      if (isFree) {
        const res = applyFreePracticeCorrect(this.progress);
        this.progress = res.nextState;
        reefAudio.playCorrect(this.progress.combo);
        this.triggerStreakEffect(0, true);
        this.emitFeedback(
          'correct',
          `Bravo ! · ${this.currentQuestion.ruleTitle}`,
          `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.ruleFormula
        );
        this.nextWaveDelay = 0.55;
        this.emitHudSnapshot();
        return;
      }

      if (isTimeAttack) {
        const res = applyTimeAttackCorrect(this.progress, this.timeAttackBaseMode);
        this.progress = res.nextState;
        this.saveBestScore(this.progress.score);
        reefAudio.playCorrect(this.progress.combo);
        this.triggerStreakEffect(res.pointsAwarded, false);
        this.emitFeedback(
          'correct',
          `+${res.pointsAwarded} pts · ${this.progress.totalCorrect} réussie${this.progress.totalCorrect > 1 ? 's' : ''}`,
          `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.ruleFormula
        );
        this.nextWaveDelay = 0.28;
        this.emitHudSnapshot();
        return;
      }

      // Active Boss encounter (10 consecutive flawless answers to defeat the marine predator)
      if (this.activeBoss) {
        const boss = this.activeBoss;
        const timeBonusRatio = this.waveTimer / Math.max(1, stage.waveTimeoutSec);
        const bossRes = applyBossCorrectAnswer(boss, this.bossStreak, this.progress, timeBonusRatio);
        this.progress = bossRes.nextState;
        this.bossStreak = bossRes.nextBossStreak;
        this.saveBestScore(this.progress.score);
        this.bossHitFlash = 0.24;
        this.bossBeamTimer = 0.38;
        this.bossBeamFromX = creature.x;
        this.bossBeamFromY = creature.y;
        this.spawnBurst(this.bossPosX, this.bossPosY, 20, boss.accentColor, 'spark');
        this.spawnParticle(this.bossPosX, this.bossPosY, 0, 0, 24, 0.48, boss.accentColor, 'ring');
        this.triggerStreakEffect(bossRes.pointsAwarded, false);

        if (bossRes.bossDefeated) {
          reefAudio.playBossVictory();
          this.spawnBurst(this.bossPosX, this.bossPosY, 34, '#FDE047', 'spark');
          this.spawnBurst(this.bossPosX, this.bossPosY, 22, '#6EE7B7', 'bubble');
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.45);

          if (!this.defeatedBossIdsThisRun.includes(boss.id)) {
            this.defeatedBossIdsThisRun.push(boss.id);
          }
          const unlockRes = unlockBossReward(boss.id, this.unlockedBossRewardIds);
          this.unlockedBossRewardIds = unlockRes.allUnlocked;
          saveUnlockedBossRewards(this.unlockedBossRewardIds);
          if (unlockRes.isNewlyUnlocked && !this.newlyUnlockedBossRewardIds.includes(boss.id)) {
            this.newlyUnlockedBossRewardIds.push(boss.id);
          }

          this.activeBoss = null;
          this.bossStreak = 0;

          if (bossRes.outcome === 'victory') {
            this.emitFeedback(
              'stageup',
              `BOSS VAINCU : ${boss.name} !`,
              `Récompense débloquée : ${boss.rewardName} (+${boss.bonusScore} pts) !`,
              `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`
            );
            this.emitHudSnapshot();
            const snap = this.buildRunSnapshot('victory');
            this.setState('gameover');
            this.callbacks.onRunEnd(snap);
            return;
          }

          const nextStage = REEF_STAGES[this.progress.stageIndex];
          this.spawnHazardsForCurrentStage();
          this.emitFeedback(
            'stageup',
            `BOSS VAINCU ! Récompense : ${boss.rewardName}`,
            `+${boss.bonusScore} pts · Coque réparée · Cap sur ${nextStage.name} (${nextStage.gradeTag}) !`,
            nextStage.ruleFormula
          );
          this.nextWaveDelay = 0.78;
          this.emitHudSnapshot();
          return;
        }

        reefAudio.playCorrect(this.progress.combo);
        this.emitFeedback(
          'correct',
          `Boss touché (${this.bossStreak}/${boss.requiredStreak}) · +${bossRes.pointsAwarded} pts`,
          `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.ruleFormula
        );
        this.nextWaveDelay = 0.42;
        this.emitHudSnapshot();
        return;
      }

      const prevStageIndex = this.progress.stageIndex;
      const willClearStage = this.progress.stageProgress + 1 >= stage.questionsToClear;
      const upcomingBoss = willClearStage ? getBossAfterStage(prevStageIndex, this.mode) : null;

      const timeBonusRatio = this.waveTimer / Math.max(1, stage.waveTimeoutSec);
      const transition = applyCorrectAnswer(this.progress, timeBonusRatio);

      if (upcomingBoss) {
        // Hold stage index until the player defeats the Boss predator (10 flawless answers)
        this.progress = {
          ...transition.nextState,
          stageIndex: prevStageIndex,
          stageProgress: stage.questionsToClear,
          hp: MAX_HULL_HP,
        };
        this.saveBestScore(this.progress.score);
        this.triggerStreakEffect(transition.pointsAwarded, false);
        this.enterBossPhase(upcomingBoss);
        this.emitHudSnapshot();
        return;
      }

      this.progress = transition.nextState;
      this.saveBestScore(this.progress.score);
      this.triggerStreakEffect(transition.pointsAwarded, false);

      if (transition.outcome === 'victory') {
        reefAudio.playStageClear();
        this.emitFeedback(
          'stageup',
          'Expédition réussie !',
          `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.ruleFormula
        );
        this.emitHudSnapshot();
        const snap = this.buildRunSnapshot('victory');
        this.setState('gameover');
        this.callbacks.onRunEnd(snap);
        return;
      }

      if (transition.stageCleared) {
        const nextStage = REEF_STAGES[this.progress.stageIndex];
        reefAudio.playStageClear();
        this.spawnHazardsForCurrentStage();
        this.emitFeedback(
          'stageup',
          `Nouveau palier : ${nextStage.name} (${nextStage.gradeTag})`,
          nextStage.shortRule,
          nextStage.ruleFormula
        );
      } else {
        reefAudio.playCorrect(this.progress.combo);
        this.emitFeedback(
          'correct',
          `+${transition.pointsAwarded} pts · ${this.currentQuestion.ruleTitle}`,
          `${this.currentQuestion.promptExpression} = ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.ruleFormula
        );
      }

      this.nextWaveDelay = 0.48;
      this.emitHudSnapshot();
    } else {
      // Wrong choice!
      if (this.progress.combo >= 2) {
        this.spawnBurst(this.sub.x, this.sub.y - 24, 10, '#94A3B8', 'bubble');
      }
      creature.state = 'ko_wrong';
      creature.koTimer = 0.4;
      creature.hitFlash = 0.1;
      this.hitstopTimer = isTimeAttack ? 0.03 : 0.05;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + (isFree || isTimeAttack ? 0.22 : 0.5));
      if (!isFree && !isTimeAttack) {
        this.sub.hurtFlash = 0.18;
      }

      this.missedItems.push({
        promptExpression: this.currentQuestion.promptExpression,
        verb: this.currentQuestion.verb,
        chosenExpression: creature.expression,
        correctExpression: this.currentQuestion.correctExpression,
        explanation: this.currentQuestion.explanation,
        ruleFormula: this.currentQuestion.ruleFormula,
      });

      if (isFree) {
        const res = applyFreePracticeWrong(this.progress);
        this.progress = res.nextState;
        reefAudio.playWrong();
        this.spawnBurst(creature.x, creature.y, 14, '#FB7185', 'puff');
        this.emitFeedback(
          'wrong',
          `Pas tout à fait (${creature.expression}) — Essaie encore !`,
          this.currentQuestion.explanation,
          this.currentQuestion.ruleFormula
        );
        this.emitHudSnapshot();
        return;
      }

      if (isTimeAttack) {
        const res = applyTimeAttackWrong(this.progress);
        this.progress = res.nextState;
        reefAudio.playWrong();
        this.spawnBurst(creature.x, creature.y, 14, '#FB7185', 'puff');
        this.emitFeedback(
          'wrong',
          `Raté (${creature.expression}) → ${this.currentQuestion.correctExpression}`,
          this.currentQuestion.explanation,
          this.currentQuestion.ruleFormula
        );
        this.nextWaveDelay = 0.45;
        this.emitHudSnapshot();
        return;
      }

      if (this.activeBoss) {
        const boss = this.activeBoss;
        const bossWrong = applyBossWrongAnswer(this.progress);
        this.progress = bossWrong.nextState;
        this.bossStreak = bossWrong.nextBossStreak;
        this.bossLungeTimer = 0.6;
        reefAudio.playWrong();
        this.spawnBurst(creature.x, creature.y, 16, '#FB7185', 'puff');
        this.spawnParticle(this.bossPosX, this.bossPosY, 0, 0, 22, 0.55, '#FB7185', 'ring');
        this.emitFeedback(
          'wrong',
          `Série Boss remise à 0/${boss.requiredStreak} ! (${creature.expression} ≠ ${this.currentQuestion.correctExpression})`,
          this.currentQuestion.explanation,
          this.currentQuestion.ruleFormula
        );
        this.emitHudSnapshot();
        if (bossWrong.outcome === 'defeat') {
          this.pendingDefeatSnapshot = this.buildRunSnapshot('defeat');
          this.defeatDelayTimer = 0.55;
        }
        return;
      }

      const res = applyWrongAnswer(this.progress);
      this.progress = res.nextState;
      reefAudio.playWrong();

      this.spawnBurst(creature.x, creature.y, 16, '#FB7185', 'puff');
      this.emitFeedback(
        'wrong',
        `Piège : ${creature.expression} ≠ ${this.currentQuestion.correctExpression}`,
        this.currentQuestion.explanation,
        this.currentQuestion.ruleFormula
      );
      this.emitHudSnapshot();

      if (res.outcome === 'defeat') {
        this.pendingDefeatSnapshot = this.buildRunSnapshot('defeat');
        this.defeatDelayTimer = 0.55;
      }
    }
  }

  private emitHudSnapshot(): void {
    const stage = REEF_STAGES[this.progress.stageIndex];
    const isFree = this.freePracticeConfig !== null;
    const isTimeAttack = this.timeAttackActive;
    const maxWaveTimer = this.activeBoss
      ? Math.max(30, stage.waveTimeoutSec - 4)
      : Math.max(1, stage.waveTimeoutSec);
    this.callbacks.onHudUpdate({
      stageIndex: this.progress.stageIndex,
      stageProgress: this.progress.stageProgress,
      stageTarget: stage.questionsToClear,
      score: this.progress.score,
      bestScore: Math.max(this.bestScore, this.progress.score),
      combo: this.progress.combo,
      maxCombo: this.progress.maxCombo,
      hp: this.progress.hp,
      maxHp: MAX_HULL_HP,
      totalAnswered: this.progress.totalAnswered,
      totalCorrect: this.progress.totalCorrect,
      elapsedSec: Math.round(this.elapsedSec),
      question: this.currentQuestion,
      choicesOrder: this.currentQuestion.choices,
      lockedChoiceIndex: this.hoveredChoiceIndex,
      waveTimeRatio:
        isFree || isTimeAttack ? 1 : Math.max(0, Math.min(1, this.waveTimer / maxWaveTimer)),
      isFreePractice: isFree,
      freePracticeSkill: this.freePracticeConfig?.skill ?? null,
      freePracticeGrade: this.freePracticeConfig?.grade ?? null,
      isTimeAttack,
      timeAttackRemainingSec: this.timeAttackRemainingSec,
      timeAttackDurationSec: this.timeAttackDurationSec,
      timeAttackBestCorrect: Math.max(
        this.timeAttackBestCorrect,
        isTimeAttack ? this.progress.totalCorrect : 0
      ),
      activeBoss: this.activeBoss,
      bossStreak: this.bossStreak,
      bossRequiredStreak: this.activeBoss ? this.activeBoss.requiredStreak : BOSS_REQUIRED_STREAK,
    });
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensureLoopRunning(): void {
    if (this.rafId === null) {
      this.startLoop();
    }
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.renderPaused || this.gameState === 'paused' || this.gameState === 'gameover') {
        this.rafId = null;
        return;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.worldTime += dt;

    // Always animate ambient fish and particles even during title or hitstop
    this.updateAmbientFish(dt);
    this.updateParticles(dt);

    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    }

    if (this.gameState === 'title') {
      // Gentle showcase hover for the submarine on the right side
      const targetX = this.width * 0.69 + Math.sin(this.worldTime * 0.7) * 26;
      const targetY = this.height * 0.52 + Math.cos(this.worldTime * 1.1) * 16;
      this.sub.x += (targetX - this.sub.x) * Math.min(1, dt * 3);
      this.sub.y += (targetY - this.sub.y) * Math.min(1, dt * 3);
      this.sub.facingRight = false;
      this.sub.tilt = Math.sin(this.worldTime * 0.9) * 0.06;
      this.sub.propellerAngle += dt * 10;

      this.sub.bubbleTimer -= dt;
      if (this.sub.bubbleTimer <= 0) {
        this.sub.bubbleTimer = 0.24;
        this.spawnParticle(
          this.sub.x + 36,
          this.sub.y + 4,
          18 + Math.random() * 14,
          -36 - Math.random() * 24,
          3 + Math.random() * 4,
          1.4,
          'rgba(224, 242, 254, 0.65)',
          'bubble'
        );
      }

      this.updateTitleCreatures(dt);
      return;
    }

    if (this.gameState !== 'playing') {
      return;
    }

    // Handle defeat final beat before showing Game Over modal
    if (this.defeatDelayTimer > 0) {
      this.defeatDelayTimer -= dt;
      if (this.defeatDelayTimer <= 0 && this.pendingDefeatSnapshot) {
        const snap = this.pendingDefeatSnapshot;
        this.pendingDefeatSnapshot = null;
        this.setState('gameover');
        this.callbacks.onRunEnd(snap);
      }
      return;
    }

    // Sim-level hitstop freeze (renders shake & flashes in real dt)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsedSec += dt;
    if (this.waveSpawnGrace > 0) this.waveSpawnGrace -= dt;
    if (this.sub.fireCooldown > 0) this.sub.fireCooldown -= dt;
    if (this.sub.invulnTimer > 0) this.sub.invulnTimer -= dt;
    if (this.sub.hurtFlash > 0) this.sub.hurtFlash -= dt;
    if (this.streakPulseTimer > 0) this.streakPulseTimer = Math.max(0, this.streakPulseTimer - dt);
    if (this.bossHitFlash > 0) this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);
    if (this.bossLungeTimer > 0) this.bossLungeTimer = Math.max(0, this.bossLungeTimer - dt);
    if (this.bossBeamTimer > 0) this.bossBeamTimer = Math.max(0, this.bossBeamTimer - dt);

    // Animate Boss predator patrolling on the right side of the reef
    if (this.activeBoss) {
      const lungeOffset = this.bossLungeTimer > 0 ? Math.sin((this.bossLungeTimer / 0.6) * Math.PI) * -95 : 0;
      const recoilOffset = this.bossHitFlash > 0 ? Math.sin((this.bossHitFlash / 0.24) * Math.PI) * 26 : 0;
      this.bossPosX =
        this.width * 0.85 + Math.cos(this.worldTime * 0.85) * 26 + lungeOffset + recoilOffset;
      this.bossPosY = this.height * 0.43 + Math.sin(this.worldTime * 1.25) * 44;
    }

    // Update floating score multiplier callouts
    for (let i = this.floatingCallouts.length - 1; i >= 0; i--) {
      const fc = this.floatingCallouts[i];
      fc.life += dt;
      fc.y += fc.vy * dt;
      fc.vy *= Math.exp(-1.8 * dt);
      if (fc.life >= fc.maxLife) {
        this.floatingCallouts.splice(i, 1);
      }
    }

    // Continuous shimmering streak bubble trail from the submarine when combo >= 2
    if (this.progress.combo >= 2) {
      this.streakBubbleTimer -= dt;
      if (this.streakBubbleTimer <= 0) {
        const cfg = getStreakVisualConfig(this.progress.combo);
        this.streakBubbleTimer = 0.11;
        const tailX = this.sub.x + (this.sub.facingRight ? -26 : 26);
        this.spawnParticle(
          tailX + (Math.random() - 0.5) * 14,
          this.sub.y - 8 + (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 16,
          -44 - Math.random() * 30,
          2.8 + Math.random() * 3.8,
          1.15,
          cfg.bubbleColor,
          'bubble'
        );
      }
    }

    // Periodic atmospheric submarine sonar ping (toggleable)
    this.ambientSonarTimer -= dt;
    if (this.ambientSonarTimer <= 0) {
      this.ambientSonarTimer = 4.2;
      if (reefAudio.isSonarEnabled() && !reefAudio.isMuted()) {
        reefAudio.playAmbientSonarPing();
        const noseX = this.sub.x + (this.sub.facingRight ? 38 : -38);
        const sonarColor = this.unlockedBossRewardIds.includes('boss_4eme')
          ? 'rgba(52, 211, 153, 0.58)'
          : 'rgba(56, 189, 248, 0.52)';
        this.spawnParticle(noseX, this.sub.y, 0, 0, 10, 0.72, sonarColor, 'ring');
      }
    }

    // Global 60s countdown tick for Contre-la-montre mode
    if (this.timeAttackActive) {
      const tick = tickTimeAttackRemaining(this.timeAttackRemainingSec, dt);
      this.timeAttackRemainingSec = tick.nextRemaining;
      if (tick.expired) {
        this.saveTimeAttackBest(this.progress.totalCorrect);
        reefAudio.playStageClear();
        const snap = this.buildRunSnapshot('time_up');
        this.emitHudSnapshot();
        this.setState('gameover');
        this.callbacks.onRunEnd(snap);
        return;
      }
    }

    // Next wave transition delay
    if (this.nextWaveDelay > 0) {
      this.nextWaveDelay -= dt;
      if (this.nextWaveDelay <= 0) {
        this.spawnWaveForCurrentStage();
      }
    } else {
      this.waveElapsedSec += dt;
      if (!this.freePracticeConfig && !this.timeAttackActive) {
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          if (this.activeBoss) {
            const boss = this.activeBoss;
            const bossWrong = applyBossWrongAnswer(this.progress);
            this.progress = bossWrong.nextState;
            this.bossStreak = bossWrong.nextBossStreak;
            this.bossLungeTimer = 0.6;
            reefAudio.playWrong();
            this.emitFeedback(
              'wrong',
              `Trop lent ! Série Boss remise à 0/${boss.requiredStreak}`,
              `La réponse était ${this.currentQuestion.correctExpression}. ${this.currentQuestion.explanation}`,
              this.currentQuestion.ruleFormula
            );
            this.emitHudSnapshot();
            if (bossWrong.outcome === 'defeat') {
              this.pendingDefeatSnapshot = this.buildRunSnapshot('defeat');
              this.defeatDelayTimer = 0.55;
              return;
            }
            this.spawnWaveForCurrentStage();
          } else {
            // Wave escaped -> gentle reminder and refresh wave without unfair instant death
            this.emitFeedback(
              'wrong',
              'Le courant a emporté les perles !',
              `La réponse était ${this.currentQuestion.correctExpression}. ${this.currentQuestion.explanation}`,
              this.currentQuestion.ruleFormula
            );
            const res = applyWrongAnswer(this.progress);
            this.progress = res.nextState;
            reefAudio.playWrong();
            this.emitHudSnapshot();
            if (res.outcome === 'defeat') {
              this.pendingDefeatSnapshot = this.buildRunSnapshot('defeat');
              this.defeatDelayTimer = 0.55;
              return;
            }
            this.spawnWaveForCurrentStage();
          }
        }
      }
    }

    this.updateSubmarine(dt);
    this.updateCreatures(dt);
    this.updateProjectile(dt);
    this.updateHazards(dt);

    // Periodic low-frequency HUD timer sync (10 Hz in Time Attack for crisp circular arc, 5 Hz otherwise)
    const hudSyncInterval = this.timeAttackActive ? 0.1 : 0.2;
    this.hudSyncAccumulator += dt;
    if (this.hudSyncAccumulator >= hudSyncInterval) {
      this.hudSyncAccumulator = 0;
      this.emitHudSnapshot();
    }
  }

  private updateAmbientFish(dt: number): void {
    for (const f of this.ambientFish) {
      f.x += f.speed * dt;
      f.y += Math.sin(this.worldTime * 1.4 + f.x * 0.01) * 6 * dt;
      if (f.x > this.width + 40) {
        f.x = -30;
        f.y = 85 + Math.random() * Math.max(160, this.height - 220);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      const progress = p.life / p.maxLife;
      p.alpha = 1 - progress;
      if (p.kind === 'ring') {
        p.size += dt * 155;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.kind === 'bubble') {
          p.vy -= 18 * dt;
        }
      }
    }
  }

  private updateTitleCreatures(dt: number): void {
    for (const c of this.creatures) {
      c.phase += dt * 1.6;
      c.x += Math.cos(c.phase * 0.5) * 18 * dt;
      c.y = c.baseY + Math.sin(c.phase) * 18;
      c.facingLeft = Math.cos(c.phase * 0.5) < 0;
    }
  }

  private updateSubmarine(dt: number): void {
    let ax = 0;
    let ay = 0;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA') || this.keysHeld.has('KeyQ')) ax -= 1;
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) ax += 1;
    if (this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW') || this.keysHeld.has('KeyZ')) ay -= 1;
    if (this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS')) ay += 1;

    if (ax !== 0 && ay !== 0) {
      const inv = 1 / Math.SQRT2;
      ax *= inv;
      ay *= inv;
    }

    const thrust = 940;
    this.sub.vx += ax * thrust * dt;
    this.sub.vy += ay * thrust * dt;

    // Water drag
    const drag = Math.exp(-4.6 * dt);
    this.sub.vx *= drag;
    this.sub.vy *= drag;

    this.sub.x += this.sub.vx * dt;
    this.sub.y += this.sub.vy * dt;

    // Keep sub in safe reef playfield with comfortable space underneath for the calculation plaque
    const minX = 56;
    const maxX = this.width - 56;
    const minY = Math.max(105, this.height * 0.16);
    const maxY = Math.max(minY + 80, this.height - 155);
    if (this.sub.x < minX) {
      this.sub.x = minX;
      this.sub.vx = Math.max(0, this.sub.vx);
    } else if (this.sub.x > maxX) {
      this.sub.x = maxX;
      this.sub.vx = Math.min(0, this.sub.vx);
    }
    if (this.sub.y < minY) {
      this.sub.y = minY;
      this.sub.vy = Math.max(0, this.sub.vy);
    } else if (this.sub.y > maxY) {
      this.sub.y = maxY;
      this.sub.vy = Math.min(0, this.sub.vy);
    }

    if (Math.abs(this.sub.vx) > 12) {
      this.sub.facingRight = this.sub.vx >= 0;
    }
    const targetTilt = Math.max(-0.24, Math.min(0.24, this.sub.vy * 0.0012));
    this.sub.tilt += (targetTilt - this.sub.tilt) * Math.min(1, dt * 8);

    // Exponentially damp squash-and-stretch back to 1
    this.sub.scaleX += (1 - this.sub.scaleX) * Math.min(1, dt * 12);
    this.sub.scaleY += (1 - this.sub.scaleY) * Math.min(1, dt * 12);

    const speed = Math.hypot(this.sub.vx, this.sub.vy);
    this.sub.propellerAngle += (5 + speed * 0.09) * dt;

    this.sub.bubbleTimer -= dt;
    if (this.sub.bubbleTimer <= 0) {
      this.sub.bubbleTimer = speed > 60 ? 0.07 : 0.24;
      const tailX = this.sub.x + (this.sub.facingRight ? -38 : 38);
      this.spawnParticle(
        tailX,
        this.sub.y + (Math.random() - 0.5) * 10,
        (this.sub.facingRight ? -24 : 24) + (Math.random() - 0.5) * 14,
        -28 - Math.random() * 24,
        2.5 + Math.random() * 3.5,
        0.95,
        'rgba(186, 230, 253, 0.72)',
        'bubble'
      );
    }
  }

  private updateCreatures(dt: number): void {
    const stage = REEF_STAGES[this.progress.stageIndex];
    const minX = 88;
    const maxX = this.width - 88;
    const minY = Math.max(145, this.height * 0.23);
    const maxY = this.height - 125;

    for (const c of this.creatures) {
      if (c.hitFlash > 0) c.hitFlash -= dt;

      if (c.state !== 'alive') {
        c.koTimer -= dt;
        c.y -= (c.state === 'ko_correct' ? 68 : -32) * dt;
        c.scaleX = Math.max(0.05, c.scaleX - dt * 1.9);
        c.scaleY = Math.max(0.05, c.scaleY - dt * 1.9);
        continue;
      }

      c.phase += dt * 2.1;

      // 4 distinct creature movement policies!
      if (c.kind === 'clownfish') {
        // Sinusoidal agile weaver
        c.x += c.vx * dt;
        c.y = c.baseY + Math.sin(c.phase * 1.35) * 28;
        if (c.x < minX) {
          c.x = minX;
          c.vx = Math.abs(c.vx);
        } else if (c.x > maxX) {
          c.x = maxX;
          c.vx = -Math.abs(c.vx);
        }
        c.facingLeft = c.vx < 0;
      } else if (c.kind === 'jellyfish') {
        // Rhythmic pulse drifter
        c.pulseTimer += dt;
        const pulseCycle = c.pulseTimer % 1.9;
        const burst = pulseCycle < 0.45 ? 1.55 : 0.42;
        c.x += c.vx * 0.78 * burst * dt;
        c.y = c.baseY + Math.cos(c.phase * 0.9) * 32;
        c.scaleX = pulseCycle < 0.45 ? 0.92 : 1.04;
        c.scaleY = pulseCycle < 0.45 ? 1.1 : 0.96;
        if (c.x < minX) {
          c.x = minX;
          c.vx = Math.abs(c.vx);
        } else if (c.x > maxX) {
          c.x = maxX;
          c.vx = -Math.abs(c.vx);
        }
        c.facingLeft = c.vx < 0;
      } else if (c.kind === 'manta') {
        // Wide graceful orbiter / glider
        c.orbitAngle += dt * (0.65 + stage.id * 0.06);
        const prevX = c.x;
        c.x = Math.max(
          minX,
          Math.min(maxX, c.orbitCenterX + Math.cos(c.orbitAngle) * c.orbitRadiusX)
        );
        c.y = Math.max(
          minY,
          Math.min(maxY, c.orbitCenterY + Math.sin(c.orbitAngle * 1.2) * c.orbitRadiusY)
        );
        c.facingLeft = c.x < prevX;
      } else {
        // Pufferfish deliberate patroller with rhythmic puff burst
        c.pulseTimer += dt;
        const dash = c.pulseTimer % 2.6 > 2.0 ? 1.65 : 0.82;
        c.x += c.vx * dash * dt;
        c.y = c.baseY + Math.sin(c.phase * 0.7) * 14;
        if (c.x < minX) {
          c.x = minX;
          c.vx = Math.abs(c.vx);
        } else if (c.x > maxX) {
          c.x = maxX;
          c.vx = -Math.abs(c.vx);
        }
        c.facingLeft = c.vx < 0;
      }

      // Direct submarine contact capture (after brief wave spawn grace)
      if (this.waveSpawnGrace <= 0 && this.nextWaveDelay <= 0) {
        const dist = Math.hypot(c.x - this.sub.x, c.y - this.sub.y);
        if (dist < c.radius + 26) {
          this.resolveCreatureHit(c);
        }
      }
    }
  }

  private updateProjectile(dt: number): void {
    if (!this.projectile.active) return;
    this.projectile.age += dt;
    if (this.projectile.age > 3.0) {
      this.projectile.active = false;
      return;
    }

    const target = this.creatures[this.projectile.targetIndex];
    if (target && target.state === 'alive') {
      const dx = target.x - this.projectile.x;
      const dy = target.y - this.projectile.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = 1900;
      this.projectile.vx = (dx / dist) * speed;
      this.projectile.vy = (dy / dist) * speed;

      this.projectile.x += this.projectile.vx * dt;
      this.projectile.y += this.projectile.vy * dt;

      if (Math.random() < 0.65) {
        this.spawnParticle(
          this.projectile.x,
          this.projectile.y,
          (Math.random() - 0.5) * 30,
          (Math.random() - 0.5) * 30,
          3.5,
          0.25,
          '#7DD3FC',
          'bubble'
        );
      }

      if (dist <= target.radius + 16) {
        this.projectile.active = false;
        this.resolveCreatureHit(target);
      }
    } else {
      this.projectile.active = false;
    }
  }

  private updateHazards(dt: number): void {
    const minX = 110;
    const maxX = this.width - 110;
    const minY = Math.max(150, this.height * 0.24);
    const maxY = this.height - 130;

    for (const h of this.hazards) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.x < minX || h.x > maxX) h.vx *= -1;
      if (h.y < minY || h.y > maxY) h.vy *= -1;
      h.x = Math.max(minX, Math.min(maxX, h.x));
      h.y = Math.max(minY, Math.min(maxY, h.y));

      // Telegraphed pulse cycle: calm (2.4s) -> telegraph (0.75s) -> active (0.55s)
      h.cycleTimer = (h.cycleTimer + dt) % 3.7;
      if (h.cycleTimer < 2.4) {
        h.state = 'calm';
        h.warnedSound = false;
      } else if (h.cycleTimer < 3.15) {
        if (!h.warnedSound) {
          h.warnedSound = true;
          reefAudio.playHazardWarning();
        }
        h.state = 'telegraph';
      } else {
        h.state = 'active';
      }

      if (h.state === 'active' && this.sub.invulnTimer <= 0 && this.defeatDelayTimer <= 0) {
        const dist = Math.hypot(h.x - this.sub.x, h.y - this.sub.y);
        if (dist < h.radius + 36) {
          this.sub.invulnTimer = 1.4;
          this.sub.hurtFlash = 0.2;
          this.hitstopTimer = 0.05;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55);

          // Knockback away from urchin
          const nx = (this.sub.x - h.x) / Math.max(1, dist);
          const ny = (this.sub.y - h.y) / Math.max(1, dist);
          this.sub.vx = nx * 320;
          this.sub.vy = ny * 260;

          const res = applyHazardHit(this.progress);
          this.progress = res.nextState;
          reefAudio.playWrong();
          this.spawnBurst(this.sub.x, this.sub.y, 14, '#FB7185', 'spark');
          this.emitFeedback(
            'hazard',
            'Oursin électrique touché !',
            'Esquive les oursins lorsqu’ils clignotent en jaune avant leur décharge.'
          );
          this.emitHudSnapshot();

          if (res.outcome === 'defeat') {
            this.pendingDefeatSnapshot = this.buildRunSnapshot('defeat');
            this.defeatDelayTimer = 0.55;
          }
        }
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Apply decaying trauma camera shake
    if (this.shakeTrauma > 0) {
      const mag = this.shakeTrauma * this.shakeTrauma * 12;
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
    }

    const stage = REEF_STAGES[this.progress.stageIndex];
    const waterTop = this.activeBoss ? this.activeBoss.waterTop : stage.waterTop;
    const waterMid = this.activeBoss ? this.activeBoss.waterMid : stage.waterMid;
    const waterDeep = this.activeBoss ? this.activeBoss.waterDeep : stage.waterDeep;
    this.drawOceanBackdrop(ctx, waterTop, waterMid, waterDeep);
    this.drawSunbeams(ctx);
    this.drawAmbientFish(ctx);
    this.drawCoralReefFloor(ctx);
    this.drawBossPredator(ctx);
    this.drawHazards(ctx);
    this.drawCreatures(ctx);
    this.drawBossStrikeBeam(ctx);
    this.drawSubmarine(ctx);
    this.drawSubmarineStreakAura(ctx);
    this.drawSubmarinePromptPlaque(ctx);
    this.drawFloatingCallouts(ctx);
    this.drawSonarProjectile(ctx);
    this.drawParticles(ctx);

    // Subtle critical-HP coral vignette when at 1 HP in playing mode (disabled in free practice and time attack)
    if (
      this.gameState === 'playing' &&
      !this.freePracticeConfig &&
      !this.timeAttackActive &&
      this.progress.hp === 1
    ) {
      const pulse = 0.14 + Math.sin(this.worldTime * 5) * 0.05;
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.32,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.68
      );
      grad.addColorStop(0, 'rgba(251, 113, 133, 0)');
      grad.addColorStop(1, `rgba(225, 29, 72, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }

  private drawOceanBackdrop(
    ctx: CanvasRenderingContext2D,
    topColor: string,
    midColor: string,
    deepColor: string
  ): void {
    const key = `${this.width}x${this.height}:${topColor}:${midColor}:${deepColor}`;
    if (this.cachedBackdropKey !== key || !this.cachedOceanGrad) {
      this.cachedBackdropKey = key;
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, topColor);
      grad.addColorStop(0.55, midColor);
      grad.addColorStop(1, deepColor);
      this.cachedOceanGrad = grad;

      const floorY = this.height - 56;
      const sandGrad = ctx.createLinearGradient(0, floorY - 12, 0, this.height);
      sandGrad.addColorStop(0, '#134E63');
      sandGrad.addColorStop(0.38, '#0A3548');
      sandGrad.addColorStop(1, '#041C2B');
      this.cachedSandGrad = sandGrad;
    }

    ctx.fillStyle = this.cachedOceanGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft sunlit surface shimmer band
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= this.width; x += 64) {
      const y = 24 + Math.sin(x * 0.014 + this.worldTime * 1.4) * 7;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawSunbeams(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.075)';
    for (let i = 0; i < 4; i++) {
      const baseX = this.width * (0.18 + i * 0.23) + Math.sin(this.worldTime * 0.35 + i) * 32;
      const beamWidth = 68 + (i % 2) * 34;
      ctx.beginPath();
      ctx.moveTo(baseX - beamWidth * 0.35, 0);
      ctx.lineTo(baseX + beamWidth * 0.35, 0);
      ctx.lineTo(baseX + beamWidth * 1.3 + 84, this.height * 0.9);
      ctx.lineTo(baseX - beamWidth * 0.2 + 54, this.height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAmbientFish(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const f of this.ambientFish) {
      const s = f.size;
      const tailWag = Math.sin(this.worldTime * 5 + f.x * 0.04) * s * 0.25;
      ctx.fillStyle = f.tint;

      // Graceful teardrop body
      ctx.beginPath();
      ctx.moveTo(f.x + s * 1.5, f.y);
      ctx.quadraticCurveTo(f.x + s * 0.3, f.y - s * 0.95, f.x - s * 1.15, f.y);
      ctx.quadraticCurveTo(f.x + s * 0.3, f.y + s * 0.95, f.x + s * 1.5, f.y);
      ctx.closePath();
      ctx.fill();

      // Forked crescent tail
      ctx.beginPath();
      ctx.moveTo(f.x - s * 1.0, f.y);
      ctx.lineTo(f.x - s * 2.1, f.y - s * 0.72 + tailWag);
      ctx.lineTo(f.x - s * 1.65, f.y + tailWag * 0.3);
      ctx.lineTo(f.x - s * 2.1, f.y + s * 0.72 + tailWag);
      ctx.closePath();
      ctx.fill();

      // Tiny dorsal silhouette
      ctx.beginPath();
      ctx.moveTo(f.x + s * 0.35, f.y - s * 0.55);
      ctx.quadraticCurveTo(f.x - s * 0.15, f.y - s * 1.25, f.x - s * 0.55, f.y - s * 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCoralReefFloor(ctx: CanvasRenderingContext2D): void {
    const floorY = this.height - 56;

    // Distant coral ridge silhouette
    ctx.save();
    ctx.fillStyle = 'rgba(4, 34, 54, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width; x += 64) {
      const bump = Math.sin(x * 0.007) * 28 + Math.cos(x * 0.017) * 14;
      ctx.lineTo(x, floorY - 26 + bump);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Rounded brain coral domes in mid-ground
    this.drawBrainCoral(ctx, this.width * 0.28, floorY + 2, 34, '#0E7490');
    this.drawBrainCoral(ctx, this.width * 0.62, floorY + 4, 42, '#0F766E');
    this.drawBrainCoral(ctx, this.width * 0.78, floorY + 1, 30, '#B45309');

    // Swaying tropical kelp & sea fans
    for (const s of this.seaweeds) {
      const baseX = s.xRatio * this.width;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.thickness;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, this.height - 16);
      for (let seg = 1; seg <= s.segments; seg++) {
        const t = seg / s.segments;
        const sway = Math.sin(this.worldTime * 1.5 + s.phase + seg * 0.55) * 15 * t;
        ctx.lineTo(baseX + sway, this.height - 16 - t * s.height);
      }
      ctx.stroke();
    }

    // Stylized coral outcrops positioned cleanly without clashing with bottom-left hint text
    this.drawCoralCluster(ctx, this.width * 0.48, floorY + 8, '#14B8A6', 0.85);
    this.drawCoralCluster(ctx, this.width * 0.72, floorY + 6, '#E16552', 0.95);
    this.drawCoralCluster(ctx, this.width * 0.91, floorY + 5, '#F59E0B', 1.05);

    // Warm tropical sandbar foreground (clean dark base for bottom HUD & hints)
    ctx.fillStyle = this.cachedSandGrad ?? '#062030';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width; x += 56) {
      const wave = Math.sin(x * 0.011 + 0.6) * 8;
      ctx.lineTo(x, floorY + wave);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawBrainCoral(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string
  ): void {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 251, 235, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.72, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }

  private drawCoralCluster(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    scale: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    const branches: Array<[number, number, number, number]> = [
      [0, 0, -24, -44],
      [-12, -22, -36, -34],
      [0, 0, 4, -56],
      [2, -28, 22, -48],
      [0, 0, 28, -36],
    ];
    for (const [x1, y1, x2, y2] of branches) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);

      if (h.state === 'telegraph') {
        const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 22);
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + pulse * 0.4).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, h.radius + 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (h.state === 'active') {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius + 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Spiky sea urchin silhouette
      const spikes = 12;
      ctx.strokeStyle = h.state === 'active' ? '#FDA4AF' : h.state === 'telegraph' ? '#FCD34D' : '#64748B';
      ctx.lineWidth = 3;
      for (let i = 0; i < spikes; i++) {
        const ang = (Math.PI * 2 * i) / spikes + this.worldTime * 0.6;
        const len = h.radius + (h.state === 'active' ? 14 : 8);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
        ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
        ctx.stroke();
      }

      ctx.fillStyle = h.state === 'active' ? '#9F1239' : '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#04182A';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Angry glowing eyes
      ctx.fillStyle = h.state === 'active' ? '#FEF08A' : '#FB7185';
      ctx.beginPath();
      ctx.arc(-5, -2, 2.8, 0, Math.PI * 2);
      ctx.arc(5, -2, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private drawCreatures(ctx: CanvasRenderingContext2D): void {
    const showPlaques = this.gameState === 'playing' || this.gameState === 'paused';

    for (const c of this.creatures) {
      if (c.state !== 'alive' && c.koTimer <= 0) continue;

      ctx.save();
      ctx.translate(c.x, c.y);

      const isHovered = showPlaques && this.hoveredChoiceIndex === c.index && c.state === 'alive';
      if (isHovered) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius + 11, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.scale((c.facingLeft ? -1 : 1) * c.scaleX, c.scaleY);

      if (c.kind === 'clownfish') {
        this.drawClownfish(ctx, c.phase);
      } else if (c.kind === 'jellyfish') {
        this.drawJellyfish(ctx, c.phase);
      } else if (c.kind === 'manta') {
        this.drawManta(ctx, c.phase);
      } else {
        this.drawPufferfish(ctx, c.phase);
      }

      if (c.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Draw crisp algebraic pearl plaque above the creature during active play
      if (showPlaques && c.state === 'alive') {
        this.drawExpressionPlaque(ctx, c, isHovered);
      }

      ctx.restore();
    }
  }

  private drawClownfish(ctx: CanvasRenderingContext2D, phase: number): void {
    const tailWag = Math.sin(this.worldTime * 7.5 + phase) * 4.5;
    const finFlutter = Math.sin(this.worldTime * 9 + phase) * 0.18;

    // Animated rounded tropical caudal tail with coral-black reef trim
    ctx.save();
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, -2);
    ctx.bezierCurveTo(-30, -16 + tailWag * 0.6, -42, -16 + tailWag, -41, tailWag);
    ctx.bezierCurveTo(-42, 16 + tailWag, -30, 16 + tailWag * 0.6, -21, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle tail fin rays
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-37, -7 + tailWag * 0.8);
    ctx.moveTo(-25, 0);
    ctx.lineTo(-38, tailWag);
    ctx.moveTo(-25, 0);
    ctx.lineTo(-37, 7 + tailWag * 0.8);
    ctx.stroke();
    ctx.restore();

    // Scalloped double dorsal fin
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -13);
    ctx.quadraticCurveTo(-7, -28, 3, -24);
    ctx.quadraticCurveTo(9, -27, 14, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ventral & anal fins
    ctx.beginPath();
    ctx.moveTo(-16, 11);
    ctx.quadraticCurveTo(-11, 23, -2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.quadraticCurveTo(6, 24, 12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hydrodynamic tapered body contour
    const traceBody = () => {
      ctx.beginPath();
      ctx.moveTo(28, 1);
      ctx.bezierCurveTo(26, -15, 6, -20, -10, -14);
      ctx.bezierCurveTo(-20, -10, -25, -4, -25, 0);
      ctx.bezierCurveTo(-25, 5, -19, 12, -8, 15);
      ctx.bezierCurveTo(8, 19, 26, 14, 28, 1);
      ctx.closePath();
    };

    ctx.save();
    traceBody();
    ctx.fillStyle = '#F97316';
    ctx.fill();

    // Clip white tropical bands & highlights cleanly inside body
    ctx.clip();

    // Warm tangerine dorsal shade & sunlit cream belly highlight
    ctx.fillStyle = 'rgba(194, 65, 12, 0.35)';
    ctx.fillRect(-30, -22, 62, 14);
    ctx.fillStyle = 'rgba(254, 215, 170, 0.42)';
    ctx.fillRect(-30, 8, 62, 14);

    // Subtle sunlit dorsal sheen
    ctx.fillStyle = 'rgba(255, 251, 235, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, -11, 18, 5, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // 3 iconic curved clownfish white stripes with crisp dark edging
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2;

    // Head band
    ctx.beginPath();
    ctx.moveTo(9, -20);
    ctx.quadraticCurveTo(14, 0, 9, 20);
    ctx.lineTo(15, 20);
    ctx.quadraticCurveTo(20, 0, 15, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center flared saddle band
    ctx.beginPath();
    ctx.moveTo(-7, -21);
    ctx.quadraticCurveTo(-1, -1, -6, 21);
    ctx.lineTo(2, 21);
    ctx.quadraticCurveTo(7, -1, 1, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail peduncle band
    ctx.beginPath();
    ctx.moveTo(-21, -14);
    ctx.quadraticCurveTo(-18, 0, -21, 14);
    ctx.lineTo(-16, 14);
    ctx.quadraticCurveTo(-13, 0, -16, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp outer body outline
    traceBody();
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Fluttering pectoral side fin
    ctx.save();
    ctx.translate(4, 5);
    ctx.rotate(finFlutter);
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-8, -4, -14, 5, -7, 11);
    ctx.bezierCurveTo(-2, 13, 4, 6, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Smiling mouth & gill arc
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 4);
    ctx.quadraticCurveTo(25, 6, 27, 4);
    ctx.stroke();

    // Multi-layered glossy eye
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(19, -4.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#041C2E';
    ctx.beginPath();
    ctx.arc(20.2, -4.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(21.1, -5.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawJellyfish(ctx: CanvasRenderingContext2D, phase: number): void {
    // Flowing translucent lacy oral arms (inner center)
    ctx.save();
    for (let j = -1; j <= 1; j += 2) {
      ctx.strokeStyle = 'rgba(255, 228, 230, 0.72)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      const sway1 = Math.sin(this.worldTime * 3.8 + phase + j) * 5;
      const sway2 = Math.cos(this.worldTime * 3.2 + phase + j) * 6;
      ctx.beginPath();
      ctx.moveTo(j * 4, 7);
      ctx.bezierCurveTo(j * 4 + sway1, 16, j * 5 - sway2, 24, j * 3 + sway1 * 0.7, 34);
      ctx.stroke();
    }

    // 5 graceful sinusoidal outer tentacles
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(251, 113, 133, 0.92)' : 'rgba(253, 164, 175, 0.85)';
      ctx.lineWidth = i === 0 ? 2.4 : 2;
      ctx.lineCap = 'round';
      const sway = Math.sin(this.worldTime * 4.4 + phase + i * 0.8) * 6.5;
      const tipSway = Math.cos(this.worldTime * 3.6 + phase + i) * 5;
      const len = 28 + (i === 0 ? 7 : Math.abs(i) === 1 ? 4 : 0);
      ctx.beginPath();
      ctx.moveTo(i * 6.8, 7);
      ctx.bezierCurveTo(i * 7 + sway, 15, i * 6.5 - sway * 0.7, 23, i * 6.5 + tipSway, len);
      ctx.stroke();
    }
    ctx.restore();

    // Bell dome with radial gradient & scalloped lower rim
    const traceBell = () => {
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.bezierCurveTo(-24, -18, -12, -24, 0, -24);
      ctx.bezierCurveTo(12, -24, 24, -18, 22, 6);
      // 4 scalloped translucent rim lobes
      ctx.quadraticCurveTo(16.5, 12, 11, 7.5);
      ctx.quadraticCurveTo(5.5, 13, 0, 8);
      ctx.quadraticCurveTo(-5.5, 13, -11, 7.5);
      ctx.quadraticCurveTo(-16.5, 12, -22, 6);
      ctx.closePath();
    };

    ctx.save();
    traceBell();
    ctx.fillStyle = '#FB7185';
    ctx.fill();

    // Clip inner bioluminescent ribs & pearl spots
    ctx.clip();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.36)';
    ctx.fillRect(-26, -2, 52, 16);
    ctx.fillStyle = 'rgba(255, 228, 230, 0.38)';
    ctx.beginPath();
    ctx.arc(-4, -14, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.35)';
    ctx.lineWidth = 1.6;
    for (const rx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(rx * 1.2, -8, rx * 1.4, 9);
      ctx.stroke();
    }

    // Glowing dorsal specular & bioluminescent dots
    ctx.fillStyle = 'rgba(255, 251, 235, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-7, -12, 7.5, 4, -0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(254, 205, 211, 0.72)';
    ctx.beginPath();
    ctx.arc(8, -11, 2.4, 0, Math.PI * 2);
    ctx.arc(12, -5, 1.8, 0, Math.PI * 2);
    ctx.arc(-11, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp outer outline
    traceBell();
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Friendly little eyes on the lower bell
    ctx.fillStyle = '#041C2E';
    ctx.beginPath();
    ctx.arc(-6, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(6, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.3, -1.7, 0.85, 0, Math.PI * 2);
    ctx.arc(6.7, -1.7, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Tropical Royal Blue Tang (Poisson-chirurgien bleu vif à queue jaune d'or) */
  private drawManta(ctx: CanvasRenderingContext2D, phase: number): void {
    const tailWag = Math.sin(this.worldTime * 8 + phase) * 5;
    const finWave = Math.sin(this.worldTime * 8.5 + phase) * 0.22;

    // Bright golden-yellow triangular wedge caudal tail
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-21, -2);
    ctx.lineTo(-40, -15 + tailWag);
    ctx.quadraticCurveTo(-36, tailWag, -40, 15 + tailWag);
    ctx.lineTo(-21, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle dark outer tail trim accent
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-25, -2);
    ctx.lineTo(-37, -10 + tailWag * 0.85);
    ctx.moveTo(-25, 2);
    ctx.lineTo(-37, 10 + tailWag * 0.85);
    ctx.stroke();
    ctx.restore();

    // Flowing royal-blue dorsal & anal fins
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-17, -10);
    ctx.bezierCurveTo(-12, -26, 6, -25, 16, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.bezierCurveTo(-10, 24, 6, 23, 14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek oval-diamond tang body contour
    const traceBody = () => {
      ctx.beginPath();
      ctx.moveTo(29, 2);
      ctx.bezierCurveTo(25, -14, 7, -20, -10, -14);
      ctx.bezierCurveTo(-20, -10, -25, -4, -25, 0);
      ctx.bezierCurveTo(-25, 4, -20, 10, -10, 14);
      ctx.bezierCurveTo(7, 20, 25, 14, 29, 2);
      ctx.closePath();
    };

    ctx.save();
    traceBody();
    ctx.fillStyle = '#0EA5E9';
    ctx.fill();

    // Clip signature dark-navy palette swoosh + yellow tail base wedge inside body
    ctx.clip();

    // Dorsal cobalt shade & bright turquoise belly highlight
    ctx.fillStyle = 'rgba(3, 105, 161, 0.42)';
    ctx.fillRect(-30, -22, 62, 14);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(-30, 9, 62, 14);

    // Signature dark midnight-blue palette marking
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(15, -18);
    ctx.bezierCurveTo(2, -16, -12, -10, -22, -6);
    ctx.lineTo(-22, 6);
    ctx.bezierCurveTo(-8, 12, 4, 10, 6, 2);
    ctx.bezierCurveTo(7, -6, 13, -7, 19, -9);
    ctx.closePath();
    ctx.fill();

    // Royal blue oval cutout inside palette
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.ellipse(-4, -1, 8, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Yellow tail-root triangle accent
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();

    // Crisp specular shine along upper curve
    ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
    ctx.beginPath();
    ctx.ellipse(4, -11, 14, 3.8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body outline
    traceBody();
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Fluttering yellow-tipped pectoral fin
    ctx.save();
    ctx.translate(4, 5);
    ctx.rotate(finWave);
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-7, -3, -15, 5, -8, 10);
    ctx.bezierCurveTo(-2, 11, 4, 5, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Delicate gill curve & smile
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(11, 1, 6, Math.PI * 0.72, Math.PI * 1.25);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(23, 5);
    ctx.quadraticCurveTo(26, 6.5, 28, 4.5);
    ctx.stroke();

    // Expressive golden-rimmed eye
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(17.5, -4, 4.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#041C2E';
    ctx.beginPath();
    ctx.arc(18.6, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(19.5, -5.1, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPufferfish(ctx: CanvasRenderingContext2D, phase: number): void {
    const tailWag = Math.sin(this.worldTime * 8.5 + phase) * 4;
    const finFlutter = Math.sin(this.worldTime * 11 + phase) * 0.28;

    // Fan-shaped translucent golden tail fin
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-19, -2);
    ctx.quadraticCurveTo(-31, -13 + tailWag, -36, -9 + tailWag);
    ctx.quadraticCurveTo(-34, tailWag, -36, 9 + tailWag);
    ctx.quadraticCurveTo(-31, 13 + tailWag, -19, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cute dorsal crest fin
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -20);
    ctx.quadraticCurveTo(-2, -29, 7, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle soft puffer spines along silhouette
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.6;
    const spineAngles = [-2.5, -2.0, -1.5, -0.95, 0.95, 1.55, 2.15, 2.6];
    for (const ang of spineAngles) {
      const bx = Math.cos(ang) * 20;
      const by = Math.sin(ang) * 19;
      const tx = Math.cos(ang) * 26.5;
      const ty = Math.sin(ang) * 25.5;
      ctx.beginPath();
      ctx.moveTo(bx - Math.sin(ang) * 3, by + Math.cos(ang) * 3);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + Math.sin(ang) * 3, by - Math.cos(ang) * 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Plump golden-amber puffer body
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();

    // Clip belly & tropical reef spots inside body
    ctx.clip();

    // Warm dorsal amber tint
    ctx.fillStyle = 'rgba(217, 119, 6, 0.38)';
    ctx.fillRect(-26, -24, 52, 15);

    // Soft cream belly curve
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.ellipse(3, 13, 20, 12, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Warm reef spots along dorsal half
    ctx.fillStyle = 'rgba(180, 83, 9, 0.48)';
    const spots: Array<[number, number, number]> = [
      [-11, -9, 3.2],
      [-4, -13, 2.8],
      [4, -14, 2.5],
      [-14, -1, 2.6],
      [-6, -4, 3.1],
      [2, -8, 2.2],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy coral cheek blush
    ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
    ctx.beginPath();
    ctx.ellipse(12, 4, 4.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outer body stroke
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 21, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Fluttering translucent side fin
    ctx.save();
    ctx.translate(-2, 4);
    ctx.rotate(finFlutter);
    ctx.fillStyle = 'rgba(254, 243, 199, 0.9)';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-5, 2, 7.5, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Adorable pursed "o" mouth
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(22.5, 3, 2.8, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big expressive glossy eye with turquoise iris ring
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(11.5, -5.5, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.arc(12.6, -5.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#041C2E';
    ctx.beginPath();
    ctx.arc(13.1, -5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(14.1, -7.0, 1.3, 0, Math.PI * 2);
    ctx.arc(11.4, -4.0, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawExpressionPlaque(
    ctx: CanvasRenderingContext2D,
    creature: CreatureActor,
    highlighted: boolean
  ): void {
    ctx.save();
    const slotNumber = creature.index + 1;
    const tokens = tokenizeMathExpression(creature.expression);
    const resPx = this.displayPrefs.resultFontSize;
    const cursivePx = computeCursiveXFontSize(resPx);
    const monoFont = `700 ${resPx}px "IBM Plex Mono", monospace`;
    const cursiveFont = `700 ${cursivePx}px "Dancing Script", "Brush Script MT", cursive`;

    // Measure exact total width across mixed enlarged cursive x and monospace segments
    let textWidth = 0;
    for (const tok of tokens) {
      ctx.font = tok.kind === 'var_x' ? cursiveFont : monoFont;
      textWidth += ctx.measureText(tok.text).width + (tok.kind === 'var_x' ? 3 : 0);
    }

    const badgeW = Math.max(24, Math.round(resPx * 1.32));
    const padX = 12;
    const plaqueW = Math.max(98, Math.ceil(textWidth) + badgeW + padX * 2 + 10);
    const plaqueH = Math.max(38, Math.ceil(Math.max(resPx * 1.85, cursivePx * 1.15)) + 8);
    const x = -plaqueW / 2;
    const y = -(plaqueH + 30);

    // Cache live bounds for accurate pointer hit-testing at any font size
    creature.plaqueW = plaqueW;
    creature.plaqueH = plaqueH;
    creature.plaqueCenterY = y + plaqueH / 2;

    // Subtle connector line from creature to plaque
    ctx.strokeStyle = highlighted ? '#FDE047' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, y + plaqueH);
    ctx.stroke();

    // Plaque container (opaque nautical dark glass, zero blur)
    ctx.fillStyle = highlighted ? 'rgba(12, 54, 82, 0.98)' : 'rgba(4, 28, 46, 0.94)';
    ctx.strokeStyle = highlighted ? '#FBBF24' : 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = highlighted ? 2.5 : 1.75;
    ctx.beginPath();
    ctx.roundRect(x, y, plaqueW, plaqueH, 10);
    ctx.fill();
    ctx.stroke();

    // Key number socket [1..4]
    ctx.fillStyle = highlighted ? '#F59E0B' : 'rgba(14, 116, 144, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 6, badgeW, plaqueH - 12, 6);
    ctx.fill();

    ctx.fillStyle = highlighted ? '#041C2E' : '#FFFBEB';
    ctx.font = `700 ${Math.max(13, Math.round(resPx * 0.72))}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(slotNumber), x + 6 + badgeW / 2, y + plaqueH / 2 + 0.5);

    // Draw algebraic result with enlarged cursive `x`, customizable result color, and upright cyan `×`
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cursorX = x + 6 + badgeW + 10;
    const centerY = y + plaqueH / 2 + 0.5;
    for (const tok of tokens) {
      if (tok.kind === 'var_x') {
        ctx.font = cursiveFont;
        ctx.fillStyle = this.displayPrefs.xVarColor;
        ctx.fillText(tok.text, cursorX + 1, centerY - 1);
        cursorX += ctx.measureText(tok.text).width + 3;
      } else if (tok.kind === 'mul') {
        ctx.font = monoFont;
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText(tok.text, cursorX, centerY);
        cursorX += ctx.measureText(tok.text).width;
      } else {
        ctx.font = monoFont;
        ctx.fillStyle = this.displayPrefs.resultColor;
        ctx.fillText(tok.text, cursorX, centerY);
        cursorX += ctx.measureText(tok.text).width;
      }
    }

    ctx.restore();
  }

  private drawSubmarinePromptPlaque(ctx: CanvasRenderingContext2D): void {
    if (this.gameState !== 'playing' && this.gameState !== 'paused') return;

    const stage = REEF_STAGES[this.progress.stageIndex] ?? REEF_STAGES[0];
    const isFree = this.freePracticeConfig !== null;
    const isTimeAttack = this.timeAttackActive;
    const isTimeUrgent = isTimeAttack && this.timeAttackRemainingSec <= 10;

    const calcPx = this.displayPrefs.calcFontSize;
    const cursivePx = computeCursiveXFontSize(calcPx);
    const monoFont = `700 ${calcPx}px "IBM Plex Mono", monospace`;
    const cursiveFont = `700 ${cursivePx}px "Dancing Script", "Brush Script MT", cursive`;
    const headerFont = '600 12px "Plus Jakarta Sans", sans-serif';

    const tokens = tokenizeMathExpression(this.currentQuestion.promptExpression);

    ctx.save();
    let exprWidth = 0;
    for (const tok of tokens) {
      ctx.font = tok.kind === 'var_x' ? cursiveFont : monoFont;
      exprWidth += ctx.measureText(tok.text).width + (tok.kind === 'var_x' ? 4 : 0);
    }

    const skillName = isFree
      ? `${
          this.freePracticeConfig?.skill === 'simplification'
            ? 'Simplification'
            : this.freePracticeConfig?.skill === 'reduction'
              ? 'Réduction'
              : 'Développement'
        } (${this.currentQuestion.grade})`
      : stage.skillLabel;
    const headerText = `${this.currentQuestion.verb} · ${skillName}`;
    ctx.font = headerFont;
    const headerWidth = ctx.measureText(headerText).width;

    const showWaveBar = !isFree && !isTimeAttack;
    const padX = 20;
    const plaqueW = Math.min(
      Math.max(210, Math.ceil(Math.max(exprWidth, headerWidth)) + padX * 2),
      this.width - 28
    );
    const exprRowH = Math.ceil(Math.max(calcPx * 1.38, cursivePx * 1.1));
    const plaqueH = 26 + exprRowH + (showWaveBar ? 14 : 10);

    const pos = clampSubmarinePlaquePosition({
      subX: this.sub.x,
      subY: this.sub.y,
      plaqueW,
      plaqueH,
      canvasW: this.width,
      canvasH: this.height,
    });

    const borderColor = isFree
      ? '#34D399'
      : isTimeAttack
        ? isTimeUrgent
          ? '#FB7185'
          : '#38BDF8'
        : '#F59E0B';

    // Subtle sonar tether linking submarine hull to the calculation plaque
    ctx.strokeStyle = borderColor;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (pos.placedAbove) {
      ctx.moveTo(this.sub.x, this.sub.y - 34);
      ctx.lineTo(pos.centerX, pos.y + plaqueH);
    } else {
      ctx.moveTo(this.sub.x, this.sub.y + 23);
      ctx.lineTo(pos.centerX, pos.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Drop shadow + solid nautical glass plaque
    ctx.fillStyle = 'rgba(2, 14, 24, 0.55)';
    ctx.beginPath();
    ctx.roundRect(pos.x, pos.y + 4, plaqueW, plaqueH, 13);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 28, 46, 0.96)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(pos.x, pos.y, plaqueW, plaqueH, 13);
    ctx.fill();
    ctx.stroke();

    // Verb & skill header line
    ctx.font = headerFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FDE68A';
    ctx.fillText(headerText, pos.x + plaqueW / 2, pos.y + 15);

    // Centered algebraic expression with enlarged cursive x and player's chosen size/color
    const exprCenterY = pos.y + 24 + exprRowH / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cursorX = pos.x + (plaqueW - exprWidth) / 2;
    for (const tok of tokens) {
      if (tok.kind === 'var_x') {
        ctx.font = cursiveFont;
        ctx.fillStyle = this.displayPrefs.xVarColor;
        ctx.fillText(tok.text, cursorX + 1.5, exprCenterY - 1);
        cursorX += ctx.measureText(tok.text).width + 4;
      } else if (tok.kind === 'mul') {
        ctx.font = monoFont;
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText(tok.text, cursorX, exprCenterY);
        cursorX += ctx.measureText(tok.text).width;
      } else {
        ctx.font = monoFont;
        ctx.fillStyle = this.displayPrefs.calcColor;
        ctx.fillText(tok.text, cursorX, exprCenterY);
        cursorX += ctx.measureText(tok.text).width;
      }
    }

    // Integrated wave current bar inside bottom of plaque (standard arcade only)
    if (showWaveBar) {
      const barPad = 14;
      const barW = plaqueW - barPad * 2;
      const barH = 4;
      const barX = pos.x + barPad;
      const barY = pos.y + plaqueH - 9;
      const ratio = Math.max(0, Math.min(1, this.waveTimer / Math.max(1, stage.waveTimeoutSec)));

      ctx.fillStyle = '#0B3550';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 2);
      ctx.fill();

      ctx.fillStyle = ratio < 0.25 ? '#FB7185' : '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(barX, barY, Math.max(0, barW * ratio), barH, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSubmarine(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.sub.x, this.sub.y);

    if (this.sub.invulnTimer > 0 && Math.floor(this.worldTime * 16) % 2 === 0 && this.gameState === 'playing') {
      ctx.globalAlpha = 0.55;
    }

    ctx.rotate(this.sub.tilt * (this.sub.facingRight ? 1 : -1));
    ctx.scale((this.sub.facingRight ? 1 : -1) * this.sub.scaleX, this.sub.scaleY);

    // Sonar headlight cone (simple semi-transparent fill for fast Canvas2D compositing)
    ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.beginPath();
    ctx.moveTo(34, -7);
    ctx.lineTo(150, -34);
    ctx.lineTo(150, 34);
    ctx.lineTo(34, 7);
    ctx.closePath();
    ctx.fill();

    // Spinning brass propeller
    const propH = 12 + Math.sin(this.sub.propellerAngle) * 5;
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-44, -propH, 7, propH * 2, 3);
    ctx.fill();
    ctx.stroke();

    // Tail stabilizer fin
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.lineTo(-38, -22);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-38, 22);
    ctx.lineTo(-24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Periscope / conning tower
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-10, -32, 22, 16, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -32);
    ctx.lineTo(2, -41);
    ctx.lineTo(11, -41);
    ctx.stroke();

    const hasGoldHull = this.unlockedBossRewardIds.includes('boss_5eme');
    const hasEmeraldSonar = this.unlockedBossRewardIds.includes('boss_4eme');

    // Main explorer hull (upgraded to shimmering royal gold trim when 5eme Boss reward unlocked)
    ctx.fillStyle = hasGoldHull ? '#FBBF24' : '#F59E0B';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (hasGoldHull) {
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -4, 30, 12, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }

    // Coral or Royal Gold trim stripe
    ctx.fillStyle = hasGoldHull ? '#FDE047' : '#EA580C';
    ctx.beginPath();
    ctx.roundRect(-24, 6, 44, 6, 3);
    ctx.fill();

    // Glass porthole window
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = hasGoldHull ? '#B45309' : '#0F4C6E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(13, -3, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Porthole reflection glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(16, -6, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Secondary porthole
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.arc(-10, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front sonar emitter nose (upgraded to Emerald Sonar when 4eme Boss reward unlocked)
    ctx.fillStyle = hasEmeraldSonar ? '#34D399' : '#38BDF8';
    ctx.strokeStyle = '#041C2E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(37, 0, hasEmeraldSonar ? 6.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawSubmarineStreakAura(ctx: CanvasRenderingContext2D): void {
    if ((this.gameState !== 'playing' && this.gameState !== 'paused') || this.progress.combo < 2) {
      return;
    }
    const cfg = getStreakVisualConfig(this.progress.combo);
    if (!cfg.active) return;

    const dir = this.sub.facingRight ? -1 : 1;
    const anchorX = this.sub.x + dir * 32;
    const anchorY = this.sub.y - 16;
    const badgeX = this.sub.x + dir * 56;
    const badgeY = Math.max(108, this.sub.y - 64 + Math.sin(this.worldTime * 4.4) * 5);
    const pulseBoost =
      this.streakPulseTimer > 0 ? 1 + Math.sin((this.streakPulseTimer / 0.58) * Math.PI) * 0.24 : 1;

    ctx.save();

    // Rising sinusoidal chaîne de bulles connecting submarine to floating multiplier orb
    for (let i = 0; i < cfg.chainBeads; i++) {
      const t = (i + 0.5) / cfg.chainBeads;
      const wavePhase = this.worldTime * 5.2 - i * 0.72;
      const bx =
        anchorX + (badgeX - anchorX) * t + Math.sin(wavePhase) * (7 + t * 5) * dir;
      const by = anchorY + (badgeY + 18 - anchorY) * t;
      const radius = 3.2 + t * 4.4 + Math.sin(wavePhase) * 0.9;

      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.strokeStyle = i % 2 === 0 ? cfg.bubbleColor : '#E0F2FE';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2, radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny specular highlight dot inside each bubble
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(bx - radius * 0.3, by - radius * 0.3, Math.max(1, radius * 0.25), 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating bubble-ring multiplier orb near the submarine
    ctx.translate(badgeX, badgeY);
    ctx.scale(pulseBoost, pulseBoost);

    // Soft outer halo ring
    ctx.strokeStyle = cfg.bubbleColor;
    ctx.globalAlpha = 0.5 + Math.sin(this.worldTime * 6) * 0.2;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Medallion bubble body
    ctx.fillStyle = 'rgba(4, 28, 46, 0.92)';
    ctx.strokeStyle = cfg.ringColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy bubble crescent shine
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();

    // Multiplier text (×2, ×3, ×4)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 16px Outfit, sans-serif';
    ctx.fillStyle = cfg.bubbleColor;
    ctx.fillText(cfg.label, 0, -3);

    // Sub-label showing exact streak count
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#E0F2FE';
    ctx.fillText(`SÉRIE ${this.progress.combo}`, 0, 11);

    ctx.restore();
  }

  private drawFloatingCallouts(ctx: CanvasRenderingContext2D): void {
    if (this.floatingCallouts.length === 0) return;
    ctx.save();
    for (const fc of this.floatingCallouts) {
      const t = Math.min(1, fc.life / fc.maxLife);
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.55) / 0.45);
      const scale = t < 0.18 ? 0.72 + (t / 0.18) * 0.36 : 1.08 - Math.min(0.08, (t - 0.18) * 0.25);

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(fc.x + Math.sin(t * 7) * 5, fc.y);
      ctx.scale(scale, scale);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 20px Outfit, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#041C2E';
      ctx.lineJoin = 'round';
      ctx.strokeText(fc.title, 0, 0);
      ctx.fillStyle = fc.accent;
      ctx.fillText(fc.title, 0, 0);

      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.lineWidth = 3.5;
      ctx.strokeText(fc.subtitle, 0, 19);
      ctx.fillStyle = '#FFFBEB';
      ctx.fillText(fc.subtitle, 0, 19);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawBossStrikeBeam(ctx: CanvasRenderingContext2D): void {
    if (!this.activeBoss || this.bossBeamTimer <= 0) return;
    const alpha = Math.max(0, Math.min(1, this.bossBeamTimer / 0.38));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = this.activeBoss.accentColor;
    ctx.lineWidth = 6 * alpha + 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.bossBeamFromX, this.bossBeamFromY);
    const midX = (this.bossBeamFromX + this.bossPosX) * 0.5;
    const midY = (this.bossBeamFromY + this.bossPosY) * 0.5 - 26;
    ctx.quadraticCurveTo(midX, midY, this.bossPosX, this.bossPosY);
    ctx.stroke();

    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawBossPredator(ctx: CanvasRenderingContext2D): void {
    if (!this.activeBoss || (this.gameState !== 'playing' && this.gameState !== 'paused')) return;
    const boss = this.activeBoss;
    const scale = this.width < 760 ? 0.72 : 1;

    ctx.save();
    ctx.translate(this.bossPosX, this.bossPosY);
    ctx.scale(scale, scale);

    // Atmospheric predatory silhouette aura
    const auraRadius = 115 + Math.sin(this.worldTime * 3) * 8;
    const aura = ctx.createRadialGradient(0, 0, 24, 0, 0, auraRadius);
    aura.addColorStop(
      0,
      this.bossLungeTimer > 0
        ? 'rgba(251, 113, 133, 0.34)'
        : boss.predatorKind === 'shark'
          ? 'rgba(245, 158, 11, 0.22)'
          : 'rgba(52, 211, 153, 0.24)'
    );
    aura.addColorStop(1, 'rgba(4, 24, 42, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    if (boss.predatorKind === 'shark') {
      this.drawBossShark(ctx);
    } else {
      this.drawBossKraken(ctx);
    }

    // White impact flash overlay on hit
    if (this.bossHitFlash > 0) {
      ctx.globalAlpha = Math.min(0.65, this.bossHitFlash * 2.8);
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.ellipse(0, 0, 88, 52, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBossShark(ctx: CanvasRenderingContext2D): void {
    const tailWag = Math.sin(this.worldTime * 4.2) * 16;
    ctx.save();

    // Powerful sweeping crescent tail fin (right side, shark faces left)
    ctx.fillStyle = '#1E3A5F';
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(64, -8);
    ctx.quadraticCurveTo(106, -42 + tailWag * 0.5, 128, -58 + tailWag);
    ctx.quadraticCurveTo(106, -12 + tailWag * 0.4, 96, 4 + tailWag * 0.25);
    ctx.quadraticCurveTo(106, 28 + tailWag * 0.4, 118, 50 + tailWag);
    ctx.quadraticCurveTo(92, 24 + tailWag * 0.3, 62, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall royal dorsal fin
    ctx.fillStyle = '#1E3A5F';
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(2, -88, 28, -78);
    ctx.quadraticCurveTo(18, -46, 36, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden royal crest stripe on dorsal fin
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -32);
    ctx.quadraticCurveTo(8, -66, 22, -68);
    ctx.stroke();

    // Lower pectoral fin
    ctx.fillStyle = '#264B73';
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 20);
    ctx.quadraticCurveTo(-8, 62, 24, 68);
    ctx.quadraticCurveTo(14, 38, 12, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torpedo predator body
    const bodyGrad = ctx.createLinearGradient(0, -40, 0, 38);
    bodyGrad.addColorStop(0, '#1B3654');
    bodyGrad.addColorStop(0.55, '#2E5882');
    bodyGrad.addColorStop(0.62, '#CBD5E1');
    bodyGrad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-104, 2);
    ctx.quadraticCurveTo(-64, -44, 12, -36);
    ctx.quadraticCurveTo(56, -28, 76, -8);
    ctx.lineTo(76, 14);
    ctx.quadraticCurveTo(46, 34, -8, 34);
    ctx.quadraticCurveTo(-62, 34, -104, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Distinctive Tiger-Shark dark vertical stripes
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const sx = -32 + i * 16;
      const topY = -28 + Math.abs(i - 2) * 2;
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.quadraticCurveTo(sx - 4, topY + 14, sx + 2, topY + 26);
      ctx.stroke();
    }

    // 4 Gill slits
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      ctx.moveTo(-36 + g * 6, -4);
      ctx.lineTo(-38 + g * 6, 12);
      ctx.stroke();
    }

    // Fierce jaw with crisp white teeth
    ctx.fillStyle = '#4C0519';
    ctx.beginPath();
    ctx.moveTo(-88, 12);
    ctx.quadraticCurveTo(-66, 26, -44, 17);
    ctx.quadraticCurveTo(-66, 12, -88, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFBEB';
    for (let t = 0; t < 5; t++) {
      const tx = -80 + t * 7;
      ctx.beginPath();
      ctx.moveTo(tx, 13);
      ctx.lineTo(tx + 3, 20);
      ctx.lineTo(tx + 6, 14);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing fierce amber predator eye
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-66, -8, 8, 6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#041424';
    ctx.beginPath();
    ctx.ellipse(-68, -8, 2.6, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(-64, -10, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBossKraken(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // 6 undulating bioluminescent tentacles sweeping out from below the mantle
    for (let i = 0; i < 6; i++) {
      const spread = (i - 2.5) * 22;
      const wave1 = Math.sin(this.worldTime * 3.1 + i * 1.1) * 18;
      const wave2 = Math.cos(this.worldTime * 2.6 + i * 0.9) * 24;
      const startX = spread * 0.55;
      const startY = 24;
      const endX = spread * 1.45 - 24 + wave2;
      const endY = 98 + (i % 2) * 14;

      ctx.strokeStyle = '#041424';
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        startX - 18 + wave1,
        startY + 28,
        endX + 18 - wave1,
        endY - 26,
        endX,
        endY
      );
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? '#4C1D95' : '#5B21B6';
      ctx.lineWidth = 11.5;
      ctx.stroke();

      // Bioluminescent emerald sucker dots
      ctx.fillStyle = '#34D399';
      for (let s = 1; s <= 3; s++) {
        const frac = s * 0.25;
        const sx = startX + (endX - startX) * frac + Math.sin(this.worldTime * 3 + i + s) * 4;
        const sy = startY + (endY - startY) * frac;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crown side fins on mantle
    ctx.fillStyle = '#6D28D9';
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-40, -34);
    ctx.quadraticCurveTo(-78, -68, -56, -86);
    ctx.quadraticCurveTo(-34, -72, -22, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(40, -34);
    ctx.quadraticCurveTo(78, -68, 56, -86);
    ctx.quadraticCurveTo(34, -72, 22, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Towering Kraken mantle dome
    const domeGrad = ctx.createRadialGradient(-14, -44, 12, 0, -24, 78);
    domeGrad.addColorStop(0, '#A855F7');
    domeGrad.addColorStop(0.55, '#6D28D9');
    domeGrad.addColorStop(1, '#3B0764');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = '#041424';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-48, 22);
    ctx.quadraticCurveTo(-62, -46, 0, -82);
    ctx.quadraticCurveTo(62, -46, 48, 22);
    ctx.quadraticCurveTo(0, 38, -48, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing emerald bioluminescent runes on mantle
    ctx.fillStyle = 'rgba(52, 211, 153, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, -48, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-22, -32, 5, 0, Math.PI * 2);
    ctx.arc(22, -32, 5, 0, Math.PI * 2);
    ctx.fill();

    // Piercing golden abyssal eyes
    for (const ex of [-22, 22]) {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#041424';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(ex, 0, 11, 8, ex < 0 ? 0.22 : -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#041424';
      ctx.beginPath();
      ctx.ellipse(ex - 2, 0, 3, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSonarProjectile(ctx: CanvasRenderingContext2D): void {
    if (!this.projectile.active) return;
    ctx.save();
    ctx.translate(this.projectile.x, this.projectile.y);
    const angle = Math.atan2(this.projectile.vy, this.projectile.vx);
    ctx.rotate(angle);

    // Acoustic sonar wave arcs
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 12, -0.9, 0.9);
    ctx.stroke();

    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-6, 0, 8, -0.85, 0.85);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
