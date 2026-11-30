import {
  BADGES_STORAGE_KEY,
  BADGE_STATS_STORAGE_KEY,
  UNDERWATER_BADGES,
  createEmptyBadgeStats,
  loadBadgeProgressStats,
  loadUnlockedBadges,
  saveBadgeProgressStats,
  saveUnlockedBadges,
  type BadgeProgressStats,
} from '../game/badges';
import {
  REEF_BOSSES,
  loadUnlockedBossRewards,
  saveUnlockedBossRewards,
} from '../game/bosses';
import {
  DEFAULT_DISPLAY_PREFS,
  loadDisplayPrefs,
  sanitizeDisplayPrefs,
  saveDisplayPrefs,
  type DisplayPrefs,
} from '../game/displayPrefs';
import type { BadgeId, BossId, RunSnapshot } from '../game/types';

export const DRIVE_BACKUP_FILENAME = 'recif-litteral-sauvegarde.json';
export const DRIVE_BACKUP_VERSION = 1;

const BEST_SCORE_STORAGE_KEY = 'recif_litteral_best_score_v1';
const TIME_ATTACK_BEST_STORAGE_KEY = 'recif_litteral_time_attack_best_v1';

export interface ReefCloudProgressPayload {
  app: 'recif-litteral';
  version: number;
  exportedAt: string;
  bestScore: number;
  timeAttackBestCorrect: number;
  unlockedBadgeIds: BadgeId[];
  badgeStats: BadgeProgressStats;
  unlockedBossRewardIds: BossId[];
  displayPrefs: DisplayPrefs;
}

function readStoredInt(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(key) ?? 0);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function buildLocalProgressPayload(): ReefCloudProgressPayload {
  return {
    app: 'recif-litteral',
    version: DRIVE_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    bestScore: readStoredInt(BEST_SCORE_STORAGE_KEY),
    timeAttackBestCorrect: readStoredInt(TIME_ATTACK_BEST_STORAGE_KEY),
    unlockedBadgeIds: loadUnlockedBadges(),
    badgeStats: loadBadgeProgressStats(),
    unlockedBossRewardIds: loadUnlockedBossRewards(),
    displayPrefs: loadDisplayPrefs(),
  };
}

const VALID_BADGE_IDS = new Set<string>(UNDERWATER_BADGES.map((b) => b.id));
const VALID_BOSS_IDS = new Set<string>(REEF_BOSSES.map((b) => b.id));

export function parseCloudProgressPayload(rawText: string): ReefCloudProgressPayload | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<ReefCloudProgressPayload> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'recif-litteral') {
      return null;
    }

    const bestScore =
      typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) && parsed.bestScore >= 0
        ? Math.floor(parsed.bestScore)
        : 0;
    const timeAttackBestCorrect =
      typeof parsed.timeAttackBestCorrect === 'number' &&
      Number.isFinite(parsed.timeAttackBestCorrect) &&
      parsed.timeAttackBestCorrect >= 0
        ? Math.floor(parsed.timeAttackBestCorrect)
        : 0;

    const unlockedBadgeIds = Array.isArray(parsed.unlockedBadgeIds)
      ? parsed.unlockedBadgeIds.filter(
          (id): id is BadgeId => typeof id === 'string' && VALID_BADGE_IDS.has(id)
        )
      : [];

    const unlockedBossRewardIds = Array.isArray(parsed.unlockedBossRewardIds)
      ? parsed.unlockedBossRewardIds.filter(
          (id): id is BossId => typeof id === 'string' && VALID_BOSS_IDS.has(id)
        )
      : [];

    const emptyStats = createEmptyBadgeStats();
    const rawStats = parsed.badgeStats && typeof parsed.badgeStats === 'object' ? parsed.badgeStats : {};
    const badgeStats: BadgeProgressStats = {
      runsPlayed: typeof rawStats.runsPlayed === 'number' ? Math.max(0, rawStats.runsPlayed) : emptyStats.runsPlayed,
      bestAnsweredInRun:
        typeof rawStats.bestAnsweredInRun === 'number'
          ? Math.max(0, rawStats.bestAnsweredInRun)
          : emptyStats.bestAnsweredInRun,
      bestCorrectInRun:
        typeof rawStats.bestCorrectInRun === 'number'
          ? Math.max(0, rawStats.bestCorrectInRun)
          : emptyStats.bestCorrectInRun,
      bestAccuracyPercent:
        typeof rawStats.bestAccuracyPercent === 'number'
          ? Math.max(0, Math.min(100, rawStats.bestAccuracyPercent))
          : emptyStats.bestAccuracyPercent,
      bestPrecisionAt4:
        typeof rawStats.bestPrecisionAt4 === 'number'
          ? Math.max(0, Math.min(100, rawStats.bestPrecisionAt4))
          : emptyStats.bestPrecisionAt4,
      bestPrecisionAt6:
        typeof rawStats.bestPrecisionAt6 === 'number'
          ? Math.max(0, Math.min(100, rawStats.bestPrecisionAt6))
          : emptyStats.bestPrecisionAt6,
      bestPrecisionAt8:
        typeof rawStats.bestPrecisionAt8 === 'number'
          ? Math.max(0, Math.min(100, rawStats.bestPrecisionAt8))
          : emptyStats.bestPrecisionAt8,
      bestAvgResponseAt3:
        typeof rawStats.bestAvgResponseAt3 === 'number' ? rawStats.bestAvgResponseAt3 : null,
      bestAvgResponseAt5:
        typeof rawStats.bestAvgResponseAt5 === 'number' ? rawStats.bestAvgResponseAt5 : null,
      bestFastestAt4: typeof rawStats.bestFastestAt4 === 'number' ? rawStats.bestFastestAt4 : null,
      overallFastestSec:
        typeof rawStats.overallFastestSec === 'number' ? rawStats.overallFastestSec : null,
    };

    const displayPrefs = sanitizeDisplayPrefs(parsed.displayPrefs ?? DEFAULT_DISPLAY_PREFS);

    return {
      app: 'recif-litteral',
      version: typeof parsed.version === 'number' ? parsed.version : DRIVE_BACKUP_VERSION,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      bestScore,
      timeAttackBestCorrect,
      unlockedBadgeIds,
      badgeStats,
      unlockedBossRewardIds,
      displayPrefs,
    };
  } catch {
    return null;
  }
}

export function applyCloudProgressLocally(payload: ReefCloudProgressPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(payload.bestScore));
    window.localStorage.setItem(TIME_ATTACK_BEST_STORAGE_KEY, String(payload.timeAttackBestCorrect));
  } catch {
    // ignore storage errors
  }
  saveUnlockedBadges(payload.unlockedBadgeIds);
  saveBadgeProgressStats(payload.badgeStats);
  saveUnlockedBossRewards(payload.unlockedBossRewardIds);
  saveDisplayPrefs(payload.displayPrefs);
  // Touch storage keys cleanly for deterministic sync
  void BADGES_STORAGE_KEY;
  void BADGE_STATS_STORAGE_KEY;
}

export function formatPedagogicalReportText(
  payload: ReefCloudProgressPayload,
  lastRun: RunSnapshot | null
): string {
  const lines: string[] = [
    '====================================================',
    'RÉCIF LITTÉRAL — BILAN DE PROGRESSION (5ème & 4ème)',
    '====================================================',
    `Date d’export : ${new Date(payload.exportedAt).toLocaleString('fr-FR')}`,
    '',
    '--- RECORDS PERSONNELS ---',
    `Meilleur score Arcade : ${payload.bestScore} pts`,
    `Record Contre-la-montre (60 s) : ${payload.timeAttackBestCorrect} bonnes réponses`,
    `Plongées enregistrées : ${payload.badgeStats.runsPlayed}`,
    `Meilleure précision : ${payload.badgeStats.runsPlayed > 0 ? `${payload.badgeStats.bestAccuracyPercent} %` : '—'}`,
    '',
    `--- BADGES SOUS-MARINS (${payload.unlockedBadgeIds.length}/${UNDERWATER_BADGES.length}) ---`,
  ];

  for (const badge of UNDERWATER_BADGES) {
    const unlocked = payload.unlockedBadgeIds.includes(badge.id);
    lines.push(`[${unlocked ? 'X' : ' '}] ${badge.name} (${badge.categoryLabel}) — ${badge.requirement}`);
  }

  lines.push(
    '',
    `--- TROPHÉES DE BOSS (${payload.unlockedBossRewardIds.length}/${REEF_BOSSES.length}) ---`
  );
  for (const boss of REEF_BOSSES) {
    const unlocked = payload.unlockedBossRewardIds.includes(boss.id);
    lines.push(
      `[${unlocked ? 'X' : ' '}] ${boss.rewardName} — ${boss.name} (${boss.grade})`
    );
  }

  if (lastRun) {
    lines.push(
      '',
      '--- DERNIÈRE PLONGÉE ---',
      `Score : ${lastRun.score} pts | Précision : ${lastRun.accuracyPercent} % (${lastRun.totalCorrect}/${lastRun.totalAnswered})`,
      `Combo max : ×${Math.max(1, lastRun.maxCombo)} | Palier atteint : ${lastRun.stageReachedName} (${lastRun.stageReachedGrade})`
    );
    if (lastRun.missedItems.length > 0) {
      lines.push('', 'Expressions à retravailler :');
      for (const item of lastRun.missedItems) {
        lines.push(
          `- ${item.verb} : ${item.promptExpression} = ${item.correctExpression} (réponse choisie : ${item.chosenExpression})`
        );
      }
    }
  }

  return lines.join('\n');
}
