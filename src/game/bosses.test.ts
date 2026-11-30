import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOSS_REQUIRED_STREAK,
  REEF_BOSSES,
  applyBossCorrectAnswer,
  applyBossWrongAnswer,
  getBossAfterStage,
  getBossById,
  unlockBossReward,
} from './bosses';
import { MAX_HULL_HP, type ProgressState } from './rules';

test('boss encounters trigger only after major difficulty tiers in progressive mode', () => {
  assert.equal(getBossAfterStage(0, 'progressive'), null);
  assert.equal(getBossAfterStage(1, 'progressive'), null);
  assert.equal(getBossAfterStage(2, 'progressive')?.id, 'boss_5eme');
  assert.equal(getBossAfterStage(3, 'progressive'), null);
  assert.equal(getBossAfterStage(4, 'progressive'), null);
  assert.equal(getBossAfterStage(5, 'progressive')?.id, 'boss_4eme');

  // Non-progressive modes should not trigger progressive bosses
  assert.equal(getBossAfterStage(2, '5eme'), null);
  assert.equal(getBossAfterStage(5, '4eme'), null);
  assert.equal(getBossAfterStage(2, 'free'), null);
  assert.equal(getBossAfterStage(5, 'time_attack'), null);
});

test('boss 5eme requires exactly 10 consecutive correct answers and resets to 0 on error', () => {
  const boss5 = getBossById('boss_5eme');
  assert.equal(boss5.requiredStreak, 10);
  assert.equal(BOSS_REQUIRED_STREAK, 10);

  let state: ProgressState = {
    stageIndex: 2,
    endStageIndex: 5,
    stageProgress: 4,
    score: 1200,
    combo: 2,
    maxCombo: 4,
    hp: 3,
    totalAnswered: 12,
    totalCorrect: 12,
  };

  let streak = 0;
  for (let i = 0; i < 4; i++) {
    const res = applyBossCorrectAnswer(boss5, streak, state, 0.6);
    assert.equal(res.bossDefeated, false);
    assert.equal(res.unlockedRewardId, null);
    assert.equal(res.nextBossStreak, i + 1);
    streak = res.nextBossStreak;
    state = res.nextState;
  }
  assert.equal(streak, 4);

  // A single mistake resets the boss streak back to 0 and costs 1 HP
  const wrong = applyBossWrongAnswer(state);
  assert.equal(wrong.nextBossStreak, 0);
  assert.equal(wrong.nextState.combo, 0);
  assert.equal(wrong.nextState.hp, 2);
  assert.equal(wrong.outcome, 'none');
  streak = wrong.nextBossStreak;
  state = wrong.nextState;

  // Now chain 10 flawless answers in a row to defeat Requin-Tigre Royal
  for (let i = 0; i < 9; i++) {
    const res = applyBossCorrectAnswer(boss5, streak, state, 0.7);
    assert.equal(res.bossDefeated, false);
    streak = res.nextBossStreak;
    state = res.nextState;
  }
  assert.equal(streak, 9);

  const defeatBlow = applyBossCorrectAnswer(boss5, streak, state, 0.8);
  assert.equal(defeatBlow.bossDefeated, true);
  assert.equal(defeatBlow.unlockedRewardId, 'boss_5eme');
  assert.equal(defeatBlow.outcome, 'none');
  assert.equal(defeatBlow.nextState.stageIndex, 3, 'advances to 4eme tier after defeating 5eme boss');
  assert.equal(defeatBlow.nextState.stageProgress, 0);
  assert.equal(defeatBlow.nextState.hp, MAX_HULL_HP, 'fully repairs hull upon defeating a boss');
  assert.ok(defeatBlow.pointsAwarded >= boss5.bonusScore, 'includes boss bounty bonus');
});

test('defeating the final 4eme boss triggers victory and unlocks its special reward', () => {
  const boss4 = getBossById('boss_4eme');
  let state: ProgressState = {
    stageIndex: 5,
    endStageIndex: 5,
    stageProgress: 5,
    score: 4000,
    combo: 9,
    maxCombo: 9,
    hp: 2,
    totalAnswered: 30,
    totalCorrect: 30,
  };

  const finalRes = applyBossCorrectAnswer(boss4, 9, state, 0.9);
  assert.equal(finalRes.bossDefeated, true);
  assert.equal(finalRes.unlockedRewardId, 'boss_4eme');
  assert.equal(finalRes.outcome, 'victory');
  assert.equal(finalRes.nextState.hp, MAX_HULL_HP);

  const firstUnlock = unlockBossReward('boss_4eme', []);
  assert.equal(firstUnlock.isNewlyUnlocked, true);
  assert.deepEqual(firstUnlock.allUnlocked, ['boss_4eme']);

  const secondUnlock = unlockBossReward('boss_5eme', firstUnlock.allUnlocked);
  assert.equal(secondUnlock.isNewlyUnlocked, true);
  assert.deepEqual(secondUnlock.allUnlocked, REEF_BOSSES.map((b) => b.id));

  const repeatUnlock = unlockBossReward('boss_4eme', secondUnlock.allUnlocked);
  assert.equal(repeatUnlock.isNewlyUnlocked, false);
});
