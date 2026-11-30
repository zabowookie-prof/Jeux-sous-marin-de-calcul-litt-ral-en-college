import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResponseTimeStats,
  createEmptyBadgeStats,
  evaluateRunBadges,
  getBadgeRemainingProgress,
  UNDERWATER_BADGES,
  updateBadgeProgressStats,
} from './badges';

test('computeResponseTimeStats computes rounded average and fastest response times', () => {
  assert.deepEqual(computeResponseTimeStats([]), {
    averageResponseSec: null,
    fastestResponseSec: null,
  });

  assert.deepEqual(computeResponseTimeStats([5.24, 3.12, 6.64]), {
    averageResponseSec: 5,
    fastestResponseSec: 3.1,
  });
});

test('evaluateRunBadges unlocks progressive precision and speed tiers accurately', () => {
  const lowRes = evaluateRunBadges(
    {
      totalAnswered: 4,
      totalCorrect: 2,
      accuracyPercent: 50,
      averageResponseSec: 12.5,
      fastestResponseSec: 9.0,
    },
    []
  );
  assert.deepEqual(lowRes.earnedThisRun, []);
  assert.deepEqual(lowRes.newlyUnlocked, []);

  const midRes = evaluateRunBadges(
    {
      totalAnswered: 6,
      totalCorrect: 6,
      accuracyPercent: 100,
      averageResponseSec: 5.4,
      fastestResponseSec: 2.8,
    },
    ['oeil_corail']
  );

  assert.deepEqual(midRes.earnedThisRun, [
    'oeil_corail',
    'perle_pure',
    'nageoire_vive',
    'torpille_sonar',
    'eclair_manta',
  ]);
  assert.ok(!midRes.newlyUnlocked.includes('oeil_corail'));
  assert.ok(midRes.newlyUnlocked.includes('perle_pure'));
  assert.ok(midRes.newlyUnlocked.includes('torpille_sonar'));
  assert.ok(midRes.newlyUnlocked.includes('eclair_manta'));
  assert.ok(!midRes.earnedThisRun.includes('maitre_lagon'));
});

test('perfect 8+ run unlocks maitre_lagon and preserves previously unlocked badges', () => {
  const res = evaluateRunBadges(
    {
      totalAnswered: 8,
      totalCorrect: 8,
      accuracyPercent: 100,
      averageResponseSec: 11.2,
      fastestResponseSec: 7.5,
    },
    ['nageoire_vive']
  );

  assert.deepEqual(res.earnedThisRun, ['oeil_corail', 'perle_pure', 'maitre_lagon']);
  assert.deepEqual(res.newlyUnlocked, ['oeil_corail', 'perle_pure', 'maitre_lagon']);
  assert.deepEqual(res.allUnlocked, ['oeil_corail', 'perle_pure', 'maitre_lagon', 'nageoire_vive']);
  assert.equal(UNDERWATER_BADGES.length, 6);
});

test('updateBadgeProgressStats and getBadgeRemainingProgress compute clear remaining targets', () => {
  const empty = createEmptyBadgeStats();
  const initialProg = getBadgeRemainingProgress('oeil_corail', [], empty);
  assert.equal(initialProg.unlocked, false);
  assert.equal(initialProg.progressRatio, 0);
  assert.ok(initialProg.remainingText.includes('4 réponses'));

  // After a run with 5 answered (60% accuracy), 3 correct, avg 8.4s, fastest 4.7s
  const afterRun = updateBadgeProgressStats(empty, {
    totalAnswered: 5,
    totalCorrect: 3,
    accuracyPercent: 60,
    averageResponseSec: 8.4,
    fastestResponseSec: 4.7,
  });

  // oeil_corail needs +15% accuracy
  const coralProg = getBadgeRemainingProgress('oeil_corail', ['nageoire_vive'], afterRun);
  assert.equal(coralProg.unlocked, false);
  assert.ok(coralProg.remainingText.includes('+15 %'), coralProg.remainingText);
  assert.equal(coralProg.progressLabel, '60 % / 75 %');

  // perle_pure needs 1 more answered question in a run
  const pearlProg = getBadgeRemainingProgress('perle_pure', ['nageoire_vive'], afterRun);
  assert.equal(pearlProg.unlocked, false);
  assert.ok(pearlProg.remainingText.includes('5/6'), pearlProg.remainingText);

  // nageoire_vive is unlocked
  const finProg = getBadgeRemainingProgress('nageoire_vive', ['nageoire_vive'], afterRun);
  assert.equal(finProg.unlocked, true);
  assert.equal(finProg.progressRatio, 1);

  // torpille_sonar needs 2 more correct answers
  const sonarProg = getBadgeRemainingProgress('torpille_sonar', ['nageoire_vive'], afterRun);
  assert.equal(sonarProg.unlocked, false);
  assert.ok(sonarProg.remainingText.includes('3/5'), sonarProg.remainingText);

  // eclair_manta needs 1 more correct answer
  const mantaProg = getBadgeRemainingProgress('eclair_manta', ['nageoire_vive'], afterRun);
  assert.equal(mantaProg.unlocked, false);
  assert.ok(mantaProg.remainingText.includes('3/4'), mantaProg.remainingText);
});
