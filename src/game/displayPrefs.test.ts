import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CALC_SIZE_RANGE,
  DEFAULT_DISPLAY_PREFS,
  RESULT_SIZE_RANGE,
  clampSubmarinePlaquePosition,
  computeCursiveXFontSize,
  sanitizeDisplayPrefs,
} from './displayPrefs';

test('sanitizeDisplayPrefs clamps out-of-range sizes and rejects invalid hex colors', () => {
  const sanitized = sanitizeDisplayPrefs({
    calcFontSize: 99,
    calcColor: 'not-a-color',
    resultFontSize: 4,
    resultColor: '#6ee7b7',
    xVarColor: '#fb7185',
  });

  assert.equal(sanitized.calcFontSize, CALC_SIZE_RANGE.max);
  assert.equal(sanitized.calcColor, DEFAULT_DISPLAY_PREFS.calcColor);
  assert.equal(sanitized.resultFontSize, RESULT_SIZE_RANGE.min);
  assert.equal(sanitized.resultColor, '#6EE7B7');
  assert.equal(sanitized.xVarColor, '#FB7185');
});

test('computeCursiveXFontSize enlarges cursive x prominently over base math size', () => {
  assert.equal(computeCursiveXFontSize(24), 44);
  assert.equal(computeCursiveXFontSize(18), 33);
  assert.ok(computeCursiveXFontSize(20) >= 36);
});

test('clampSubmarinePlaquePosition positions plaque under submarine and respects viewport margins', () => {
  const normal = clampSubmarinePlaquePosition({
    subX: 280,
    subY: 400,
    plaqueW: 240,
    plaqueH: 74,
    canvasW: 1280,
    canvasH: 720,
  });
  assert.equal(normal.placedAbove, false);
  assert.equal(normal.y, 432);
  assert.equal(normal.x, 160);

  // Near left edge -> clamped inside sideMargin
  const nearLeft = clampSubmarinePlaquePosition({
    subX: 56,
    subY: 400,
    plaqueW: 260,
    plaqueH: 74,
    canvasW: 1280,
    canvasH: 720,
  });
  assert.equal(nearLeft.x, 14);
  assert.equal(nearLeft.placedAbove, false);

  // Near bottom sonar bar -> avoids overlapping bottom safe margin
  const nearBottom = clampSubmarinePlaquePosition({
    subX: 300,
    subY: 615,
    plaqueW: 240,
    plaqueH: 76,
    canvasW: 1280,
    canvasH: 720,
  });
  assert.ok(nearBottom.y + 76 <= 720 - 92);
});
