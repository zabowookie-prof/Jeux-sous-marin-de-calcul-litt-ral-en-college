export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'victory' | 'defeat' | 'practice_complete' | 'time_up';

export type DifficultyMode = 'progressive' | '5eme' | '4eme' | 'free' | 'time_attack';

export type GradeLevel = '5ème' | '4ème';

export type FreePracticeGrade = '5eme' | '4eme' | 'mix';

export type SkillCategory = 'simplification' | 'reduction' | 'developpement';

export interface FreePracticeConfig {
  skill: SkillCategory;
  grade: FreePracticeGrade;
}

export type CreatureKind = 'clownfish' | 'jellyfish' | 'manta' | 'puffer';

export interface ReefStage {
  id: number;
  code: string;
  name: string;
  grade: GradeLevel;
  gradeTag: string;
  skill: SkillCategory;
  skillLabel: string;
  usesNegatives: boolean;
  questionsToClear: number;
  baseSpeed: number;
  hazardCount: number;
  waveTimeoutSec: number;
  shortRule: string;
  ruleFormula: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  accentColor: string;
}

export interface AlgebraQuestion {
  id: string;
  stageId: number;
  grade: GradeLevel;
  skill: SkillCategory;
  verb: string;
  promptExpression: string;
  choices: [string, string, string, string];
  correctIndex: number;
  correctExpression: string;
  ruleTitle: string;
  ruleFormula: string;
  explanation: string;
  /** Evaluator for automated verification across arbitrary numeric values of x and y */
  evalPrompt?: (x: number, y?: number) => number;
  evalCorrect?: (x: number, y?: number) => number;
}

export interface MissedItem {
  promptExpression: string;
  verb: string;
  chosenExpression: string;
  correctExpression: string;
  explanation: string;
  ruleFormula: string;
}

export interface FeedbackBanner {
  id: number;
  kind: 'correct' | 'wrong' | 'stageup' | 'hazard';
  title: string;
  detail: string;
  formula?: string;
}

export type BossId = 'boss_5eme' | 'boss_4eme';

export type BossPredatorKind = 'shark' | 'kraken';

export interface BossSpec {
  id: BossId;
  afterStageIndex: number;
  name: string;
  title: string;
  predatorKind: BossPredatorKind;
  grade: GradeLevel;
  questionStagePool: number[];
  requiredStreak: number;
  bonusScore: number;
  rewardName: string;
  rewardDescription: string;
  accentColor: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
}

export interface HudSnapshot {
  stageIndex: number;
  stageProgress: number;
  stageTarget: number;
  score: number;
  bestScore: number;
  combo: number;
  maxCombo: number;
  hp: number;
  maxHp: number;
  totalAnswered: number;
  totalCorrect: number;
  elapsedSec: number;
  question: AlgebraQuestion;
  choicesOrder: [string, string, string, string];
  lockedChoiceIndex: number | null;
  waveTimeRatio: number;
  isFreePractice: boolean;
  freePracticeSkill: SkillCategory | null;
  freePracticeGrade: FreePracticeGrade | null;
  isTimeAttack: boolean;
  timeAttackRemainingSec: number;
  timeAttackDurationSec: number;
  timeAttackBestCorrect: number;
  activeBoss: BossSpec | null;
  bossStreak: number;
  bossRequiredStreak: number;
}

export type BadgeCategory = 'precision' | 'rapidite';

export type BadgeId =
  | 'oeil_corail'
  | 'perle_pure'
  | 'maitre_lagon'
  | 'nageoire_vive'
  | 'torpille_sonar'
  | 'eclair_manta';

export interface UnderwaterBadge {
  id: BadgeId;
  name: string;
  category: BadgeCategory;
  categoryLabel: string;
  tier: 1 | 2 | 3;
  requirement: string;
  accentColor: string;
}

export interface RunSnapshot {
  outcome: GameOutcome;
  mode: DifficultyMode;
  isFreePractice: boolean;
  freePracticeSkill?: SkillCategory;
  freePracticeGrade?: FreePracticeGrade;
  isTimeAttack: boolean;
  timeAttackDurationSec?: number;
  timeAttackBestCorrect?: number;
  score: number;
  bestScore: number;
  maxCombo: number;
  stageReachedIndex: number;
  stageReachedName: string;
  stageReachedGrade: GradeLevel;
  totalAnswered: number;
  totalCorrect: number;
  accuracyPercent: number;
  elapsedSec: number;
  averageResponseSec: number | null;
  fastestResponseSec: number | null;
  earnedThisRunBadgeIds: BadgeId[];
  newlyUnlockedBadgeIds: BadgeId[];
  allUnlockedBadgeIds: BadgeId[];
  defeatedBossIdsThisRun: BossId[];
  newlyUnlockedBossRewardIds: BossId[];
  allUnlockedBossRewardIds: BossId[];
  missedItems: MissedItem[];
}

export interface LessonChapter {
  id: string;
  stageId: number;
  grade: GradeLevel;
  difficultyLabel: string;
  skill: SkillCategory;
  shortTitle: string;
  title: string;
  summary: string;
  keyRuleTitle: string;
  keyRuleFormula: string;
  examples: Array<{
    before: string;
    step: string;
    after: string;
  }>;
  pitfallWrong: string;
  pitfallRight: string;
  pitfallNote: string;
  interactiveType:
    | 'simplify_pos'
    | 'reduce_pos'
    | 'distribute_pos'
    | 'reduce_rel'
    | 'distribute_neg'
    | 'double_dist';
}
