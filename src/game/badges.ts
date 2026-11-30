import type { BadgeId, UnderwaterBadge } from './types';

export const BADGES_STORAGE_KEY = 'recif_litteral_badges_v1';
export const BADGE_STATS_STORAGE_KEY = 'recif_litteral_badge_stats_v1';

export const UNDERWATER_BADGES: UnderwaterBadge[] = [
  {
    id: 'oeil_corail',
    name: 'Œil de Corail',
    category: 'precision',
    categoryLabel: 'Précision',
    tier: 1,
    requirement: '≥ 75 % de précision (min. 4 réponses)',
    accentColor: '#38BDF8',
  },
  {
    id: 'perle_pure',
    name: 'Perle Parfaite',
    category: 'precision',
    categoryLabel: 'Précision',
    tier: 2,
    requirement: '≥ 90 % de précision (min. 6 réponses)',
    accentColor: '#34D399',
  },
  {
    id: 'maitre_lagon',
    name: 'Maître du Lagon',
    category: 'precision',
    categoryLabel: 'Précision',
    tier: 3,
    requirement: '100 % de précision (min. 8 réponses)',
    accentColor: '#FBBF24',
  },
  {
    id: 'nageoire_vive',
    name: 'Nageoire Vive',
    category: 'rapidite',
    categoryLabel: 'Rapidité',
    tier: 1,
    requirement: 'Moyenne ≤ 10 s / bonne réponse (min. 3)',
    accentColor: '#2DD4BF',
  },
  {
    id: 'torpille_sonar',
    name: 'Torpille Sonar',
    category: 'rapidite',
    categoryLabel: 'Rapidité',
    tier: 2,
    requirement: 'Moyenne ≤ 6 s / bonne réponse (min. 5)',
    accentColor: '#F59E0B',
  },
  {
    id: 'eclair_manta',
    name: 'Éclair Manta',
    category: 'rapidite',
    categoryLabel: 'Rapidité',
    tier: 3,
    requirement: 'Record ≤ 3,5 s sur une réponse (min. 4 justes)',
    accentColor: '#FB7185',
  },
];

export interface BadgeEvalMetrics {
  totalAnswered: number;
  totalCorrect: number;
  accuracyPercent: number;
  averageResponseSec: number | null;
  fastestResponseSec: number | null;
}

export interface BadgeEvaluationResult {
  earnedThisRun: BadgeId[];
  newlyUnlocked: BadgeId[];
  allUnlocked: BadgeId[];
}

export interface BadgeProgressStats {
  runsPlayed: number;
  bestAnsweredInRun: number;
  bestCorrectInRun: number;
  bestAccuracyPercent: number;
  bestPrecisionAt4: number;
  bestPrecisionAt6: number;
  bestPrecisionAt8: number;
  bestAvgResponseAt3: number | null;
  bestAvgResponseAt5: number | null;
  bestFastestAt4: number | null;
  overallFastestSec: number | null;
}

export interface BadgeRemainingProgress {
  unlocked: boolean;
  progressRatio: number;
  progressLabel: string;
  remainingText: string;
}

export function createEmptyBadgeStats(): BadgeProgressStats {
  return {
    runsPlayed: 0,
    bestAnsweredInRun: 0,
    bestCorrectInRun: 0,
    bestAccuracyPercent: 0,
    bestPrecisionAt4: 0,
    bestPrecisionAt6: 0,
    bestPrecisionAt8: 0,
    bestAvgResponseAt3: null,
    bestAvgResponseAt5: null,
    bestFastestAt4: null,
    overallFastestSec: null,
  };
}

function minNullable(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

export function updateBadgeProgressStats(
  prev: BadgeProgressStats,
  metrics: BadgeEvalMetrics
): BadgeProgressStats {
  return {
    runsPlayed: prev.runsPlayed + 1,
    bestAnsweredInRun: Math.max(prev.bestAnsweredInRun, metrics.totalAnswered),
    bestCorrectInRun: Math.max(prev.bestCorrectInRun, metrics.totalCorrect),
    bestAccuracyPercent:
      metrics.totalAnswered > 0
        ? Math.max(prev.bestAccuracyPercent, metrics.accuracyPercent)
        : prev.bestAccuracyPercent,
    bestPrecisionAt4:
      metrics.totalAnswered >= 4
        ? Math.max(prev.bestPrecisionAt4, metrics.accuracyPercent)
        : prev.bestPrecisionAt4,
    bestPrecisionAt6:
      metrics.totalAnswered >= 6
        ? Math.max(prev.bestPrecisionAt6, metrics.accuracyPercent)
        : prev.bestPrecisionAt6,
    bestPrecisionAt8:
      metrics.totalAnswered >= 8
        ? Math.max(prev.bestPrecisionAt8, metrics.accuracyPercent)
        : prev.bestPrecisionAt8,
    bestAvgResponseAt3:
      metrics.totalCorrect >= 3
        ? minNullable(prev.bestAvgResponseAt3, metrics.averageResponseSec)
        : prev.bestAvgResponseAt3,
    bestAvgResponseAt5:
      metrics.totalCorrect >= 5
        ? minNullable(prev.bestAvgResponseAt5, metrics.averageResponseSec)
        : prev.bestAvgResponseAt5,
    bestFastestAt4:
      metrics.totalCorrect >= 4
        ? minNullable(prev.bestFastestAt4, metrics.fastestResponseSec)
        : prev.bestFastestAt4,
    overallFastestSec: minNullable(prev.overallFastestSec, metrics.fastestResponseSec),
  };
}

function fmtSecFr(val: number): string {
  return `${val.toFixed(1).replace('.', ',')} s`;
}

export function getBadgeRemainingProgress(
  id: BadgeId,
  unlockedIds: readonly BadgeId[],
  stats: BadgeProgressStats
): BadgeRemainingProgress {
  if (unlockedIds.includes(id)) {
    return {
      unlocked: true,
      progressRatio: 1,
      progressLabel: '100 %',
      remainingText: 'Badge obtenu — palier maîtrisé !',
    };
  }

  const clamp01 = (v: number) => Math.max(0, Math.min(0.95, v));

  if (id === 'oeil_corail' || id === 'perle_pure' || id === 'maitre_lagon') {
    const minAns = id === 'oeil_corail' ? 4 : id === 'perle_pure' ? 6 : 8;
    const targetAcc = id === 'oeil_corail' ? 75 : id === 'perle_pure' ? 90 : 100;
    const bestAccForTier =
      id === 'oeil_corail'
        ? stats.bestPrecisionAt4
        : id === 'perle_pure'
          ? stats.bestPrecisionAt6
          : stats.bestPrecisionAt8;

    if (stats.runsPlayed === 0) {
      return {
        unlocked: false,
        progressRatio: 0,
        progressLabel: `0 / ${minAns} rép.`,
        remainingText: `Lance une plongée d’au moins ${minAns} réponses avec ${targetAcc} % de précision.`,
      };
    }

    if (stats.bestAnsweredInRun < minAns) {
      const missing = minAns - stats.bestAnsweredInRun;
      const ratio = clamp01((stats.bestAnsweredInRun / minAns) * 0.65);
      return {
        unlocked: false,
        progressRatio: ratio,
        progressLabel: `${stats.bestAnsweredInRun} / ${minAns} rép.`,
        remainingText: `Record : ${stats.bestAnsweredInRun}/${minAns} réponses en une partie — réponds à ${missing} question${missing > 1 ? 's' : ''} de plus (≥ ${targetAcc} % de précision).`,
      };
    }

    const gap = Math.max(1, targetAcc - bestAccForTier);
    const ratio = clamp01(bestAccForTier / targetAcc);
    return {
      unlocked: false,
      progressRatio: ratio,
      progressLabel: `${bestAccForTier} % / ${targetAcc} %`,
      remainingText: `Meilleur essai : ${bestAccForTier} % — gagne encore +${gap} % de précision sur une partie d’au moins ${minAns} réponses.`,
    };
  }

  if (id === 'nageoire_vive' || id === 'torpille_sonar') {
    const minCorrect = id === 'nageoire_vive' ? 3 : 5;
    const targetSec = id === 'nageoire_vive' ? 10 : 6;
    const bestAvg = id === 'nageoire_vive' ? stats.bestAvgResponseAt3 : stats.bestAvgResponseAt5;

    if (stats.runsPlayed === 0) {
      return {
        unlocked: false,
        progressRatio: 0,
        progressLabel: `0 / ${minCorrect} justes`,
        remainingText: `Obtiens au moins ${minCorrect} bonnes réponses avec une moyenne ≤ ${targetSec} s.`,
      };
    }

    if (stats.bestCorrectInRun < minCorrect || bestAvg === null) {
      const missing = Math.max(1, minCorrect - stats.bestCorrectInRun);
      const ratio = clamp01((stats.bestCorrectInRun / minCorrect) * 0.65);
      return {
        unlocked: false,
        progressRatio: ratio,
        progressLabel: `${stats.bestCorrectInRun} / ${minCorrect} justes`,
        remainingText: `Record : ${stats.bestCorrectInRun}/${minCorrect} bonnes réponses — réussis ${missing} bonne${missing > 1 ? 's' : ''} réponse${missing > 1 ? 's' : ''} de plus en ≤ ${targetSec} s de moyenne.`,
      };
    }

    const delta = Math.max(0.1, Math.round((bestAvg - targetSec) * 10) / 10);
    const ratio = clamp01(targetSec / bestAvg);
    return {
      unlocked: false,
      progressRatio: ratio,
      progressLabel: `${fmtSecFr(bestAvg)} → ≤ ${targetSec} s`,
      remainingText: `Meilleure moyenne : ${fmtSecFr(bestAvg)} — gagne encore ${fmtSecFr(delta)} par réponse pour atteindre ≤ ${targetSec} s.`,
    };
  }

  // eclair_manta: fastest <= 3.5s with min 4 correct
  const minCorrect = 4;
  const targetSec = 3.5;
  if (stats.runsPlayed === 0) {
    return {
      unlocked: false,
      progressRatio: 0,
      progressLabel: '0 / 4 justes',
      remainingText: 'Réussis au moins 4 bonnes réponses en une partie, dont une en ≤ 3,5 s.',
    };
  }

  if (stats.bestCorrectInRun < minCorrect || stats.bestFastestAt4 === null) {
    const missing = Math.max(1, minCorrect - stats.bestCorrectInRun);
    const ratio = clamp01((stats.bestCorrectInRun / minCorrect) * 0.65);
    const fastHint =
      stats.overallFastestSec !== null
        ? ` (meilleur réflexe : ${fmtSecFr(stats.overallFastestSec)})`
        : '';
    return {
      unlocked: false,
      progressRatio: ratio,
      progressLabel: `${stats.bestCorrectInRun} / 4 justes`,
      remainingText: `Record : ${stats.bestCorrectInRun}/4 bonnes réponses${fastHint} — atteins encore ${missing} bonne${missing > 1 ? 's' : ''} réponse${missing > 1 ? 's' : ''} en une partie.`,
    };
  }

  const delta = Math.max(0.1, Math.round((stats.bestFastestAt4 - targetSec) * 10) / 10);
  const ratio = clamp01(targetSec / stats.bestFastestAt4);
  return {
    unlocked: false,
    progressRatio: ratio,
    progressLabel: `${fmtSecFr(stats.bestFastestAt4)} → ≤ 3,5 s`,
    remainingText: `Meilleur réflexe : ${fmtSecFr(stats.bestFastestAt4)} — gagne encore ${fmtSecFr(delta)} sur une réponse pour passer sous 3,5 s.`,
  };
}

export function computeResponseTimeStats(responseTimesSec: number[]): {
  averageResponseSec: number | null;
  fastestResponseSec: number | null;
} {
  const valid = responseTimesSec.filter((t) => Number.isFinite(t) && t > 0);
  if (valid.length === 0) {
    return { averageResponseSec: null, fastestResponseSec: null };
  }
  const sum = valid.reduce((acc, v) => acc + v, 0);
  const avg = Math.round((sum / valid.length) * 10) / 10;
  const fastest = Math.round(Math.min(...valid) * 10) / 10;
  return { averageResponseSec: avg, fastestResponseSec: fastest };
}

export function evaluateRunBadges(
  metrics: BadgeEvalMetrics,
  previouslyUnlocked: readonly BadgeId[]
): BadgeEvaluationResult {
  const earned: BadgeId[] = [];
  const { totalAnswered, totalCorrect, accuracyPercent, averageResponseSec, fastestResponseSec } =
    metrics;

  // Precision tiers
  if (totalAnswered >= 4 && accuracyPercent >= 75) {
    earned.push('oeil_corail');
  }
  if (totalAnswered >= 6 && accuracyPercent >= 90) {
    earned.push('perle_pure');
  }
  if (totalAnswered >= 8 && accuracyPercent === 100) {
    earned.push('maitre_lagon');
  }

  // Speed tiers
  if (totalCorrect >= 3 && averageResponseSec !== null && averageResponseSec <= 10) {
    earned.push('nageoire_vive');
  }
  if (totalCorrect >= 5 && averageResponseSec !== null && averageResponseSec <= 6) {
    earned.push('torpille_sonar');
  }
  if (totalCorrect >= 4 && fastestResponseSec !== null && fastestResponseSec <= 3.5) {
    earned.push('eclair_manta');
  }

  const prevSet = new Set<BadgeId>(previouslyUnlocked);
  const newlyUnlocked = earned.filter((id) => !prevSet.has(id));
  const merged = new Set<BadgeId>([...previouslyUnlocked, ...earned]);

  // Preserve canonical catalog order
  const allUnlocked = UNDERWATER_BADGES.map((b) => b.id).filter((id) => merged.has(id));

  return {
    earnedThisRun: earned,
    newlyUnlocked,
    allUnlocked,
  };
}

const VALID_BADGE_IDS = new Set<string>(UNDERWATER_BADGES.map((b) => b.id));

export function loadUnlockedBadges(): BadgeId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BADGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BadgeId => typeof item === 'string' && VALID_BADGE_IDS.has(item)
    );
  } catch {
    return [];
  }
}

export function saveUnlockedBadges(ids: readonly BadgeId[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BADGES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function loadBadgeProgressStats(): BadgeProgressStats {
  const empty = createEmptyBadgeStats();
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(BADGE_STATS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<BadgeProgressStats>;
    return {
      runsPlayed: typeof parsed.runsPlayed === 'number' ? parsed.runsPlayed : 0,
      bestAnsweredInRun: typeof parsed.bestAnsweredInRun === 'number' ? parsed.bestAnsweredInRun : 0,
      bestCorrectInRun: typeof parsed.bestCorrectInRun === 'number' ? parsed.bestCorrectInRun : 0,
      bestAccuracyPercent:
        typeof parsed.bestAccuracyPercent === 'number' ? parsed.bestAccuracyPercent : 0,
      bestPrecisionAt4: typeof parsed.bestPrecisionAt4 === 'number' ? parsed.bestPrecisionAt4 : 0,
      bestPrecisionAt6: typeof parsed.bestPrecisionAt6 === 'number' ? parsed.bestPrecisionAt6 : 0,
      bestPrecisionAt8: typeof parsed.bestPrecisionAt8 === 'number' ? parsed.bestPrecisionAt8 : 0,
      bestAvgResponseAt3:
        typeof parsed.bestAvgResponseAt3 === 'number' ? parsed.bestAvgResponseAt3 : null,
      bestAvgResponseAt5:
        typeof parsed.bestAvgResponseAt5 === 'number' ? parsed.bestAvgResponseAt5 : null,
      bestFastestAt4: typeof parsed.bestFastestAt4 === 'number' ? parsed.bestFastestAt4 : null,
      overallFastestSec:
        typeof parsed.overallFastestSec === 'number' ? parsed.overallFastestSec : null,
    };
  } catch {
    return empty;
  }
}

export function saveBadgeProgressStats(stats: BadgeProgressStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BADGE_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}
