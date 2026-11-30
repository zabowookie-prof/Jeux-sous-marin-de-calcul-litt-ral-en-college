import type { DifficultyMode, GameOutcome, ReefStage } from './types';

export const MAX_HULL_HP = 4;
export const TIME_ATTACK_DURATION_SEC = 60;

export const REEF_STAGES: ReefStage[] = [
  {
    id: 0,
    code: '5E-1',
    name: 'Lagon Clair',
    grade: '5ème',
    gradeTag: '5ème · Facile',
    skill: 'simplification',
    skillLabel: "Simplification d'écriture",
    usesNegatives: false,
    questionsToClear: 4,
    baseSpeed: 58,
    hazardCount: 0,
    waveTimeoutSec: 36,
    shortRule: 'On supprime le signe × devant une lettre ou une parenthèse.',
    ruleFormula: 'a × x = ax  ·  1 × x = x  ·  x × x = x²',
    waterTop: '#1493A8',
    waterMid: '#0A5E7A',
    waterDeep: '#042C44',
    accentColor: '#38BDF8',
  },
  {
    id: 1,
    code: '5E-2',
    name: 'Jardin de Corail',
    grade: '5ème',
    gradeTag: '5ème · Facile',
    skill: 'reduction',
    skillLabel: 'Réduction (entiers positifs)',
    usesNegatives: false,
    questionsToClear: 4,
    baseSpeed: 64,
    hazardCount: 0,
    waveTimeoutSec: 36,
    shortRule: 'On regroupe uniquement les termes de la même famille (x², x, nombres).',
    ruleFormula: 'ax + bx = (a + b)x',
    waterTop: '#0F8E9F',
    waterMid: '#08566F',
    waterDeep: '#04273D',
    accentColor: '#34D399',
  },
  {
    id: 2,
    code: '5E-3',
    name: 'Récif Doré',
    grade: '5ème',
    gradeTag: '5ème · Facile',
    skill: 'developpement',
    skillLabel: 'Distributivité simple (positifs)',
    usesNegatives: false,
    questionsToClear: 4,
    baseSpeed: 70,
    hazardCount: 1,
    waveTimeoutSec: 38,
    shortRule: 'On multiplie le facteur devant la parenthèse par chaque terme intérieur.',
    ruleFormula: 'k(a + b) = ka + kb',
    waterTop: '#0E839B',
    waterMid: '#084D6B',
    waterDeep: '#042339',
    accentColor: '#F59E0B',
  },
  {
    id: 3,
    code: '4E-1',
    name: 'Passe des Raies',
    grade: '4ème',
    gradeTag: '4ème · Avancé',
    skill: 'reduction',
    skillLabel: 'Simplification & réduction (relatifs)',
    usesNegatives: true,
    questionsToClear: 4,
    baseSpeed: 76,
    hazardCount: 1,
    waveTimeoutSec: 38,
    shortRule: 'Avec les nombres relatifs, additionne ou multiplie en respectant la règle des signes.',
    ruleFormula: '4x − 9x = −5x  ·  (−a) × (−b) = +ab',
    waterTop: '#0C7490',
    waterMid: '#074363',
    waterDeep: '#031E33',
    accentColor: '#2DD4BF',
  },
  {
    id: 4,
    code: '4E-2',
    name: 'Grotte des Méduses',
    grade: '4ème',
    gradeTag: '4ème · Avancé',
    skill: 'developpement',
    skillLabel: 'Parenthèses & facteur négatif',
    usesNegatives: true,
    questionsToClear: 4,
    baseSpeed: 82,
    hazardCount: 2,
    waveTimeoutSec: 40,
    shortRule: 'Un signe − devant une parenthèse change tous les signes à l’intérieur.',
    ruleFormula: '−(a − b) = −a + b  ·  −k(a − b) = −ka + kb',
    waterTop: '#0B6584',
    waterMid: '#063958',
    waterDeep: '#031A2D',
    accentColor: '#FB7185',
  },
  {
    id: 5,
    code: '4E-3',
    name: 'Abysse Émeraude',
    grade: '4ème',
    gradeTag: '4ème · Avancé',
    skill: 'developpement',
    skillLabel: 'Double distributivité & mixte',
    usesNegatives: true,
    questionsToClear: 5,
    baseSpeed: 88,
    hazardCount: 2,
    waveTimeoutSec: 44,
    shortRule: 'Distribue chaque terme de la première parenthèse sur la seconde, puis réduis.',
    ruleFormula: '(a + b)(c + d) = ac + ad + bc + bd',
    waterTop: '#095875',
    waterMid: '#05314E',
    waterDeep: '#021526',
    accentColor: '#FBBF24',
  },
];

export function getStageRangeForMode(
  mode: DifficultyMode,
  customStartStage?: number
): { startStage: number; endStage: number } {
  if (typeof customStartStage === 'number' && customStartStage >= 0 && customStartStage < REEF_STAGES.length) {
    return {
      startStage: customStartStage,
      endStage: REEF_STAGES.length - 1,
    };
  }
  switch (mode) {
    case '5eme':
      return { startStage: 0, endStage: 2 };
    case '4eme':
      return { startStage: 3, endStage: 5 };
    case 'progressive':
    default:
      return { startStage: 0, endStage: 5 };
  }
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 8) return 4;
  if (combo >= 5) return 3;
  if (combo >= 2) return 2;
  return 1;
}

export interface StreakVisualConfig {
  active: boolean;
  multiplier: number;
  tier: 0 | 1 | 2 | 3;
  label: string;
  ringColor: string;
  bubbleColor: string;
  burstCount: number;
  chainBeads: number;
}

export function getStreakVisualConfig(combo: number): StreakVisualConfig {
  if (combo >= 8) {
    return {
      active: true,
      multiplier: 4,
      tier: 3,
      label: '×4',
      ringColor: '#FB7185',
      bubbleColor: '#FDA4AF',
      burstCount: 18,
      chainBeads: 11,
    };
  }
  if (combo >= 5) {
    return {
      active: true,
      multiplier: 3,
      tier: 2,
      label: '×3',
      ringColor: '#F59E0B',
      bubbleColor: '#FDE047',
      burstCount: 14,
      chainBeads: 8,
    };
  }
  if (combo >= 2) {
    return {
      active: true,
      multiplier: 2,
      tier: 1,
      label: '×2',
      ringColor: '#34D399',
      bubbleColor: '#6EE7B7',
      burstCount: 10,
      chainBeads: 6,
    };
  }
  return {
    active: false,
    multiplier: 1,
    tier: 0,
    label: '',
    ringColor: '#38BDF8',
    bubbleColor: '#BAE6FD',
    burstCount: 0,
    chainBeads: 0,
  };
}

export function calculateAnswerPoints(stageIndex: number, nextCombo: number, timeBonusRatio: number): number {
  const base = 100 + stageIndex * 25;
  const multiplier = getComboMultiplier(nextCombo);
  const clampedRatio = Math.max(0, Math.min(1, timeBonusRatio));
  const speedBonus = Math.round(clampedRatio * 40);
  return Math.round((base + speedBonus) * multiplier);
}

export interface ProgressState {
  stageIndex: number;
  endStageIndex: number;
  stageProgress: number;
  score: number;
  combo: number;
  maxCombo: number;
  hp: number;
  totalAnswered: number;
  totalCorrect: number;
}

export interface ProgressTransition {
  nextState: ProgressState;
  pointsAwarded: number;
  stageCleared: boolean;
  outcome: GameOutcome;
}

export function applyCorrectAnswer(
  state: ProgressState,
  timeBonusRatio: number
): ProgressTransition {
  const nextCombo = state.combo + 1;
  const pointsAwarded = calculateAnswerPoints(state.stageIndex, nextCombo, timeBonusRatio);
  const stage = REEF_STAGES[state.stageIndex];
  const nextProgress = state.stageProgress + 1;
  const stageCleared = nextProgress >= stage.questionsToClear;

  let nextStageIndex = state.stageIndex;
  let finalStageProgress = nextProgress;
  let outcome: GameOutcome = 'none';
  let nextHp = state.hp;

  if (stageCleared) {
    if (state.stageIndex >= state.endStageIndex) {
      outcome = 'victory';
    } else {
      nextStageIndex = state.stageIndex + 1;
      finalStageProgress = 0;
      // Reward clearing a reef zone with +1 hull repair up to max
      nextHp = Math.min(MAX_HULL_HP, state.hp + 1);
    }
  }

  return {
    nextState: {
      ...state,
      stageIndex: nextStageIndex,
      stageProgress: finalStageProgress,
      score: state.score + pointsAwarded,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      hp: nextHp,
      totalAnswered: state.totalAnswered + 1,
      totalCorrect: state.totalCorrect + 1,
    },
    pointsAwarded,
    stageCleared,
    outcome,
  };
}

export function applyWrongAnswer(state: ProgressState): {
  nextState: ProgressState;
  outcome: GameOutcome;
} {
  const nextHp = Math.max(0, state.hp - 1);
  return {
    nextState: {
      ...state,
      combo: 0,
      hp: nextHp,
      totalAnswered: state.totalAnswered + 1,
    },
    outcome: nextHp <= 0 ? 'defeat' : 'none',
  };
}

export function applyHazardHit(state: ProgressState): {
  nextState: ProgressState;
  outcome: GameOutcome;
} {
  const nextHp = Math.max(0, state.hp - 1);
  return {
    nextState: {
      ...state,
      combo: 0,
      hp: nextHp,
    },
    outcome: nextHp <= 0 ? 'defeat' : 'none',
  };
}

export function computeAccuracyPercent(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.round((correct / total) * 100);
}

export function applyFreePracticeCorrect(state: ProgressState): {
  nextState: ProgressState;
  outcome: GameOutcome;
} {
  const nextCombo = state.combo + 1;
  return {
    nextState: {
      ...state,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      totalAnswered: state.totalAnswered + 1,
      totalCorrect: state.totalCorrect + 1,
    },
    outcome: 'none',
  };
}

export function applyFreePracticeWrong(state: ProgressState): {
  nextState: ProgressState;
  outcome: GameOutcome;
} {
  return {
    nextState: {
      ...state,
      combo: 0,
      totalAnswered: state.totalAnswered + 1,
    },
    outcome: 'none',
  };
}

export function applyTimeAttackCorrect(
  state: ProgressState,
  baseMode: 'progressive' | '5eme' | '4eme'
): {
  nextState: ProgressState;
  pointsAwarded: number;
  outcome: GameOutcome;
} {
  const nextCombo = state.combo + 1;
  const nextTotalCorrect = state.totalCorrect + 1;
  const pointsAwarded = calculateAnswerPoints(state.stageIndex, nextCombo, 0.75);

  let nextStageIndex = state.stageIndex;
  if (baseMode === 'progressive') {
    nextStageIndex = Math.min(REEF_STAGES.length - 1, Math.floor(nextTotalCorrect / 3));
  } else if (baseMode === '5eme') {
    nextStageIndex = nextTotalCorrect % 3;
  } else {
    nextStageIndex = 3 + (nextTotalCorrect % 3);
  }

  return {
    nextState: {
      ...state,
      stageIndex: nextStageIndex,
      score: state.score + pointsAwarded,
      combo: nextCombo,
      maxCombo: Math.max(state.maxCombo, nextCombo),
      totalAnswered: state.totalAnswered + 1,
      totalCorrect: nextTotalCorrect,
    },
    pointsAwarded,
    outcome: 'none',
  };
}

export function applyTimeAttackWrong(state: ProgressState): {
  nextState: ProgressState;
  outcome: GameOutcome;
} {
  return {
    nextState: {
      ...state,
      combo: 0,
      totalAnswered: state.totalAnswered + 1,
    },
    outcome: 'none',
  };
}

export function tickTimeAttackRemaining(
  remainingSec: number,
  dt: number
): { nextRemaining: number; expired: boolean } {
  const nextRemaining = Math.max(0, remainingSec - Math.max(0, dt));
  return {
    nextRemaining,
    expired: nextRemaining <= 0,
  };
}


