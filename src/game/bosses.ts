import { MAX_HULL_HP, calculateAnswerPoints, type ProgressState } from './rules';
import type { BossId, BossSpec, DifficultyMode, GameOutcome } from './types';

export const BOSS_REQUIRED_STREAK = 10;
export const BOSS_REWARDS_STORAGE_KEY = 'recif_litteral_boss_rewards_v1';

export const REEF_BOSSES: BossSpec[] = [
  {
    id: 'boss_5eme',
    afterStageIndex: 2,
    name: 'Requin-Tigre Royal',
    title: 'Boss 5ème · Gardien du Récif Doré',
    predatorKind: 'shark',
    grade: '5ème',
    questionStagePool: [0, 1, 2],
    requiredStreak: BOSS_REQUIRED_STREAK,
    bonusScore: 500,
    rewardName: 'Coque Dorée du Lagon',
    rewardDescription:
      'Blindage doré sur ton sous-marin, +500 pts de prime et trophée du Requin-Tigre.',
    accentColor: '#F59E0B',
    waterTop: '#16657A',
    waterMid: '#0A3B54',
    waterDeep: '#041A2B',
  },
  {
    id: 'boss_4eme',
    afterStageIndex: 5,
    name: 'Kraken des Abysses',
    title: 'Boss 4ème · Seigneur des Nombres Relatifs',
    predatorKind: 'kraken',
    grade: '4ème',
    questionStagePool: [3, 4, 5],
    requiredStreak: BOSS_REQUIRED_STREAK,
    bonusScore: 1000,
    rewardName: 'Sonar Émeraude des Abysses',
    rewardDescription:
      'Émetteur sonar émeraude légendaire, +1 000 pts de prime et couronne du Kraken.',
    accentColor: '#34D399',
    waterTop: '#1E3A5F',
    waterMid: '#122244',
    waterDeep: '#070E24',
  },
];

export function getBossById(id: BossId): BossSpec {
  return REEF_BOSSES.find((b) => b.id === id) ?? REEF_BOSSES[0];
}

/**
 * Returns the Boss encounter triggered after clearing a major difficulty tier
 * in Progressive mode (after stage 2 = end of 5ème; after stage 5 = end of 4ème).
 */
export function getBossAfterStage(
  clearedStageIndex: number,
  mode: DifficultyMode
): BossSpec | null {
  if (mode !== 'progressive') return null;
  return REEF_BOSSES.find((b) => b.afterStageIndex === clearedStageIndex) ?? null;
}

export interface BossCorrectTransition {
  nextState: ProgressState;
  nextBossStreak: number;
  pointsAwarded: number;
  bossDefeated: boolean;
  unlockedRewardId: BossId | null;
  outcome: GameOutcome;
}

export function applyBossCorrectAnswer(
  boss: BossSpec,
  currentBossStreak: number,
  state: ProgressState,
  timeBonusRatio: number
): BossCorrectTransition {
  const nextCombo = state.combo + 1;
  const nextBossStreak = currentBossStreak + 1;
  const basePoints = calculateAnswerPoints(state.stageIndex, nextCombo, timeBonusRatio);
  const bossDefeated = nextBossStreak >= boss.requiredStreak;
  const pointsAwarded = basePoints + (bossDefeated ? boss.bonusScore : 0);

  let nextStageIndex = state.stageIndex;
  let nextStageProgress = state.stageProgress;
  let nextHp = state.hp;
  let outcome: GameOutcome = 'none';

  if (bossDefeated) {
    nextHp = MAX_HULL_HP;
    if (state.stageIndex >= state.endStageIndex) {
      outcome = 'victory';
    } else {
      nextStageIndex = state.stageIndex + 1;
      nextStageProgress = 0;
    }
  }

  return {
    nextState: {
      ...state,
      stageIndex: nextStageIndex,
      stageProgress: nextStageProgress,
      score: state.score + pointsAwarded,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      hp: nextHp,
      totalAnswered: state.totalAnswered + 1,
      totalCorrect: state.totalCorrect + 1,
    },
    nextBossStreak: bossDefeated ? boss.requiredStreak : nextBossStreak,
    pointsAwarded,
    bossDefeated,
    unlockedRewardId: bossDefeated ? boss.id : null,
    outcome,
  };
}

export interface BossWrongTransition {
  nextState: ProgressState;
  nextBossStreak: 0;
  outcome: GameOutcome;
}

export function applyBossWrongAnswer(state: ProgressState): BossWrongTransition {
  const nextHp = Math.max(0, state.hp - 1);
  return {
    nextState: {
      ...state,
      combo: 0,
      hp: nextHp,
      totalAnswered: state.totalAnswered + 1,
    },
    nextBossStreak: 0,
    outcome: nextHp <= 0 ? 'defeat' : 'none',
  };
}

const VALID_BOSS_IDS = new Set<string>(REEF_BOSSES.map((b) => b.id));

export function loadUnlockedBossRewards(): BossId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BOSS_REWARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BossId => typeof item === 'string' && VALID_BOSS_IDS.has(item)
    );
  } catch {
    return [];
  }
}

export function saveUnlockedBossRewards(ids: readonly BossId[]): void {
  if (typeof window === 'undefined') return;
  try {
    const canonical = REEF_BOSSES.map((b) => b.id).filter((id) => ids.includes(id));
    window.localStorage.setItem(BOSS_REWARDS_STORAGE_KEY, JSON.stringify(canonical));
  } catch {
    // ignore storage restrictions
  }
}

export function unlockBossReward(
  id: BossId,
  existing: readonly BossId[]
): { allUnlocked: BossId[]; isNewlyUnlocked: boolean } {
  const isNewlyUnlocked = !existing.includes(id);
  const merged = new Set<BossId>([...existing, id]);
  const allUnlocked = REEF_BOSSES.map((b) => b.id).filter((bid) => merged.has(bid));
  return { allUnlocked, isNewlyUnlocked };
}
