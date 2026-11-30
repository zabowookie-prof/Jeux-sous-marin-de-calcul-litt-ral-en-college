import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededRng,
  formatPoly,
  formatTwoVar,
  generateQuestionForSkill,
  generateQuestionForStage,
} from './algebraEngine';
import type { FreePracticeGrade, SkillCategory } from './types';

test('formatPoly formats positive, negative, zero, and unit coefficients properly', () => {
  assert.equal(formatPoly(1, 1, 1), 'x² + x + 1');
  assert.equal(formatPoly(-1, -1, -5), '−x² − x − 5');
  assert.equal(formatPoly(0, 3, -4), '3x − 4');
  assert.equal(formatPoly(2, 0, -7), '2x² − 7');
  assert.equal(formatPoly(0, 0, 0), '0');
});

test('formatTwoVar formats x and y linear combinations cleanly', () => {
  assert.equal(formatTwoVar(3, 5), '3x + 5y');
  assert.equal(formatTwoVar(1, -1, 4), 'x − y + 4');
});

test('all 6 reef stages generate algebraically exact answers and 4 unique choices', () => {
  const rng = createSeededRng(20261128);
  const testInputs: Array<[number, number]> = [
    [2, 3],
    [-3, 5],
    [7, -2],
    [0, 4],
  ];

  for (let stageId = 0; stageId < 6; stageId++) {
    for (let sample = 0; sample < 25; sample++) {
      const q = generateQuestionForStage(stageId, rng);

      assert.equal(q.stageId, stageId);
      assert.equal(q.choices.length, 4, `Stage ${stageId} must have 4 choices`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, 'correctIndex must be within 0..3');
      assert.equal(q.choices[q.correctIndex], q.correctExpression, 'correctIndex must point to correctExpression');

      const uniqueChoices = new Set(q.choices);
      assert.equal(uniqueChoices.size, 4, `Stage ${stageId} choices must be unique: ${q.choices.join(' | ')}`);

      assert.ok(q.promptExpression.length > 0, 'promptExpression must not be empty');
      assert.ok(q.explanation.length > 0, 'explanation must not be empty');

      if (stageId <= 2) {
        assert.equal(q.grade, '5ème');
      } else {
        assert.equal(q.grade, '4ème');
      }

      if (q.evalPrompt && q.evalCorrect) {
        for (const [x, y] of testInputs) {
          assert.equal(
            q.evalPrompt(x, y) + 0,
            q.evalCorrect(x, y) + 0,
            `Stage ${stageId} algebraic mismatch for "${q.promptExpression}" => "${q.correctExpression}" at x=${x}, y=${y}`
          );
        }
      }
    }
  }
});

test('5ème stages 0 and 1 stay positive while 4ème stages include negative numbers', () => {
  const rng = createSeededRng(4242);
  let sawNegativeIn4eme = false;

  for (let i = 0; i < 30; i++) {
    const q0 = generateQuestionForStage(0, rng);
    assert.ok(!q0.correctExpression.includes('−'), `Stage 0 should stay positive: ${q0.correctExpression}`);
  }

  for (let stageId = 3; stageId <= 5; stageId++) {
    for (let i = 0; i < 15; i++) {
      const q = generateQuestionForStage(stageId, rng);
      if (q.promptExpression.includes('−') || q.correctExpression.includes('−')) {
        sawNegativeIn4eme = true;
      }
    }
  }
  assert.equal(sawNegativeIn4eme, true, '4ème stages must exercise negative / relative numbers');
});

test('generateQuestionForSkill matches exact skill and grade filter with algebraic equivalence', () => {
  const rng = createSeededRng(771122);
  const skills: SkillCategory[] = ['simplification', 'reduction', 'developpement'];
  const grades: FreePracticeGrade[] = ['5eme', '4eme', 'mix'];
  const inputs: Array<[number, number]> = [
    [2, 5],
    [-4, 3],
    [6, -1],
  ];

  for (const skill of skills) {
    for (const grade of grades) {
      for (let i = 0; i < 30; i++) {
        const q = generateQuestionForSkill(skill, grade, rng);
        assert.equal(q.skill, skill, `Expected skill=${skill}, got ${q.skill}`);
        if (grade === '5eme') {
          assert.equal(q.grade, '5ème');
        } else if (grade === '4eme') {
          assert.equal(q.grade, '4ème');
        }
        assert.equal(new Set(q.choices).size, 4);
        assert.equal(q.choices[q.correctIndex], q.correctExpression);
        if (q.evalPrompt && q.evalCorrect) {
          for (const [x, y] of inputs) {
            assert.equal(
              q.evalPrompt(x, y) + 0,
              q.evalCorrect(x, y) + 0,
              `Mismatch for ${skill}/${grade}: "${q.promptExpression}" => "${q.correctExpression}"`
            );
          }
        }
      }
    }
  }
});

