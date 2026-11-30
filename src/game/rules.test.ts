import test from 'node:test';
import assert from 'node:assert/strict';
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
  calculateAnswerPoints,
  computeAccuracyPercent,
  getComboMultiplier,
  getStageRangeForMode,
  getStreakVisualConfig,
  tickTimeAttackRemaining,
  type ProgressState,
} from './rules';

test('stage ranges match progressive, 5eme, 4eme, and custom chapter selection', () => {
  assert.deepEqual(getStageRangeForMode('progressive'), { startStage: 0, endStage: 5 });
  assert.deepEqual(getStageRangeForMode('5eme'), { startStage: 0, endStage: 2 });
  assert.deepEqual(getStageRangeForMode('4eme'), { startStage: 3, endStage: 5 });
  assert.deepEqual(getStageRangeForMode('progressive', 4), { startStage: 4, endStage: 5 });
});

test('combo multipliers and answer scoring scale progressively', () => {
  assert.equal(getComboMultiplier(1), 1);
  assert.equal(getComboMultiplier(2), 2);
  assert.equal(getComboMultiplier(5), 3);
  assert.equal(getComboMultiplier(8), 4);

  const p1 = calculateAnswerPoints(0, 1, 0.5);
  const p2 = calculateAnswerPoints(0, 3, 0.5);
  const p3 = calculateAnswerPoints(4, 3, 0.5);
  assert.ok(p2 > p1, 'higher combo awards more points');
  assert.ok(p3 > p2, 'deeper stage awards more points');
});

test('answering enough questions advances stage, repairs hull, and triggers victory at endStageIndex', () => {
  let state: ProgressState = {
    stageIndex: 0,
    endStageIndex: 1,
    stageProgress: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hp: MAX_HULL_HP - 1,
    totalAnswered: 0,
    totalCorrect: 0,
  };

  // Clear stage 0 (4 questions)
  for (let i = 0; i < REEF_STAGES[0].questionsToClear - 1; i++) {
    const res = applyCorrectAnswer(state, 0.7);
    assert.equal(res.stageCleared, false);
    assert.equal(res.outcome, 'none');
    state = res.nextState;
  }

  const stageClearRes = applyCorrectAnswer(state, 0.8);
  assert.equal(stageClearRes.stageCleared, true);
  assert.equal(stageClearRes.outcome, 'none');
  assert.equal(stageClearRes.nextState.stageIndex, 1);
  assert.equal(stageClearRes.nextState.stageProgress, 0);
  assert.equal(stageClearRes.nextState.hp, MAX_HULL_HP, 'clearing a stage repairs 1 hull point');
  state = stageClearRes.nextState;

  // Clear stage 1 (endStageIndex = 1) -> victory
  for (let i = 0; i < REEF_STAGES[1].questionsToClear - 1; i++) {
    state = applyCorrectAnswer(state, 0.5).nextState;
  }
  const victoryRes = applyCorrectAnswer(state, 0.5);
  assert.equal(victoryRes.stageCleared, true);
  assert.equal(victoryRes.outcome, 'victory');
});

test('wrong answers and hazard hits deplete hull HP to 0 and trigger defeat', () => {
  let state: ProgressState = {
    stageIndex: 3,
    endStageIndex: 5,
    stageProgress: 1,
    score: 400,
    combo: 3,
    maxCombo: 3,
    hp: 2,
    totalAnswered: 3,
    totalCorrect: 3,
  };

  const wrong1 = applyWrongAnswer(state);
  assert.equal(wrong1.outcome, 'none');
  assert.equal(wrong1.nextState.hp, 1);
  assert.equal(wrong1.nextState.combo, 0);

  const hazardKo = applyHazardHit(wrong1.nextState);
  assert.equal(hazardKo.outcome, 'defeat');
  assert.equal(hazardKo.nextState.hp, 0);
});

test('accuracy computation handles zero and normal counts', () => {
  assert.equal(computeAccuracyPercent(0, 0), 100);
  assert.equal(computeAccuracyPercent(7, 10), 70);
  assert.equal(computeAccuracyPercent(3, 3), 100);
});

test('free practice mode never loses hull HP or triggers defeat even after repeated wrong answers', () => {
  let state: ProgressState = {
    stageIndex: 0,
    endStageIndex: 0,
    stageProgress: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hp: MAX_HULL_HP,
    totalAnswered: 0,
    totalCorrect: 0,
  };

  for (let i = 0; i < 6; i++) {
    const wrong = applyFreePracticeWrong(state);
    assert.equal(wrong.outcome, 'none');
    assert.equal(wrong.nextState.hp, MAX_HULL_HP);
    assert.equal(wrong.nextState.combo, 0);
    state = wrong.nextState;
  }
  assert.equal(state.totalAnswered, 6);
  assert.equal(state.totalCorrect, 0);

  const ok1 = applyFreePracticeCorrect(state);
  assert.equal(ok1.outcome, 'none');
  assert.equal(ok1.nextState.combo, 1);
  assert.equal(ok1.nextState.maxCombo, 1);
  assert.equal(ok1.nextState.totalCorrect, 1);
  assert.equal(ok1.nextState.totalAnswered, 7);
  assert.equal(ok1.nextState.hp, MAX_HULL_HP);
});

test('time attack mode runs 60s countdown, ramps stages, never loses HP, and expires cleanly at 0', () => {
  assert.equal(TIME_ATTACK_DURATION_SEC, 60);

  let state: ProgressState = {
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

  for (let i = 0; i < 4; i++) {
    const res = applyTimeAttackCorrect(state, 'progressive');
    assert.equal(res.outcome, 'none');
    assert.ok(res.pointsAwarded > 0);
    state = res.nextState;
  }
  assert.equal(state.totalCorrect, 4);
  assert.equal(state.stageIndex, 1, 'progressive time attack ramps up after 3 correct answers');

  const wrong = applyTimeAttackWrong(state);
  assert.equal(wrong.outcome, 'none');
  assert.equal(wrong.nextState.combo, 0);
  assert.equal(wrong.nextState.hp, MAX_HULL_HP, 'wrong answers do not drain HP in time attack');
  assert.equal(wrong.nextState.totalAnswered, 5);

  const midTick = tickTimeAttackRemaining(12.5, 2.5);
  assert.equal(midTick.nextRemaining, 10);
  assert.equal(midTick.expired, false);

  const endTick = tickTimeAttackRemaining(0.2, 0.5);
  assert.equal(endTick.nextRemaining, 0);
  assert.equal(endTick.expired, true);
});

test('streak visual config scales bubble chain beads and floating multiplier tiers', () => {
  assert.equal(getStreakVisualConfig(0).active, false);
  assert.equal(getStreakVisualConfig(1).active, false);

  const t1 = getStreakVisualConfig(2);
  assert.equal(t1.active, true);
  assert.equal(t1.tier, 1);
  assert.equal(t1.label, '×2');
  assert.ok(t1.chainBeads >= 5);

  const t2 = getStreakVisualConfig(5);
  assert.equal(t2.tier, 2);
  assert.equal(t2.label, '×3');
  assert.ok(t2.chainBeads > t1.chainBeads);

  const t3 = getStreakVisualConfig(8);
  assert.equal(t3.tier, 3);
  assert.equal(t3.label, '×4');
  assert.ok(t3.chainBeads > t2.chainBeads);
});


