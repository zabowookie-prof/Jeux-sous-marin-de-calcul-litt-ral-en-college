import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIVE_BACKUP_VERSION,
  formatPedagogicalReportText,
  parseCloudProgressPayload,
  type ReefCloudProgressPayload,
} from './driveProgress';
import { createEmptyBadgeStats } from '../game/badges';
import { DEFAULT_DISPLAY_PREFS } from '../game/displayPrefs';

test('parseCloudProgressPayload validates genuine backups and rejects malformed payloads', () => {
  assert.equal(parseCloudProgressPayload('not json'), null);
  assert.equal(parseCloudProgressPayload(JSON.stringify({ app: 'other' })), null);

  const valid: ReefCloudProgressPayload = {
    app: 'recif-litteral',
    version: DRIVE_BACKUP_VERSION,
    exportedAt: '2026-11-30T12:00:00.000Z',
    bestScore: 3450,
    timeAttackBestCorrect: 14,
    unlockedBadgeIds: ['oeil_corail', 'nageoire_vive'],
    badgeStats: { ...createEmptyBadgeStats(), runsPlayed: 5, bestAccuracyPercent: 92 },
    unlockedBossRewardIds: ['boss_5eme'],
    displayPrefs: { ...DEFAULT_DISPLAY_PREFS, calcFontSize: 28 },
  };

  const parsed = parseCloudProgressPayload(JSON.stringify(valid));
  assert.ok(parsed);
  assert.equal(parsed.bestScore, 3450);
  assert.equal(parsed.timeAttackBestCorrect, 14);
  assert.deepEqual(parsed.unlockedBadgeIds, ['oeil_corail', 'nageoire_vive']);
  assert.deepEqual(parsed.unlockedBossRewardIds, ['boss_5eme']);
  assert.equal(parsed.displayPrefs.calcFontSize, 28);
});

test('parseCloudProgressPayload strips unknown badge or boss IDs safely', () => {
  const dirty = {
    app: 'recif-litteral',
    bestScore: -50,
    unlockedBadgeIds: ['oeil_corail', 'fake_badge'],
    unlockedBossRewardIds: ['boss_4eme', 'unknown_boss'],
    displayPrefs: { calcFontSize: 999, calcColor: 'not-a-color' },
  };
  const parsed = parseCloudProgressPayload(JSON.stringify(dirty));
  assert.ok(parsed);
  assert.equal(parsed.bestScore, 0);
  assert.deepEqual(parsed.unlockedBadgeIds, ['oeil_corail']);
  assert.deepEqual(parsed.unlockedBossRewardIds, ['boss_4eme']);
  assert.equal(parsed.displayPrefs.calcColor, DEFAULT_DISPLAY_PREFS.calcColor);
});

test('formatPedagogicalReportText outputs readable French summary including Boss trophies and badges', () => {
  const payload: ReefCloudProgressPayload = {
    app: 'recif-litteral',
    version: DRIVE_BACKUP_VERSION,
    exportedAt: '2026-11-30T12:00:00.000Z',
    bestScore: 2200,
    timeAttackBestCorrect: 11,
    unlockedBadgeIds: ['oeil_corail'],
    badgeStats: { ...createEmptyBadgeStats(), runsPlayed: 3, bestAccuracyPercent: 88 },
    unlockedBossRewardIds: ['boss_5eme'],
    displayPrefs: DEFAULT_DISPLAY_PREFS,
  };
  const text = formatPedagogicalReportText(payload, null);
  assert.ok(text.includes('RÉCIF LITTÉRAL'));
  assert.ok(text.includes('2200 pts'));
  assert.ok(text.includes('[X] Œil de Corail'));
  assert.ok(text.includes('[X] Coque Dorée du Lagon'));
  assert.ok(text.includes('[ ] Sonar Émeraude des Abysses'));
});
