import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizeMathExpression } from './mathText';

test('separates variable x and multiplication sign × cleanly', () => {
  assert.deepEqual(tokenizeMathExpression('3 × x + 7'), [
    { kind: 'text', text: '3 ' },
    { kind: 'mul', text: '×' },
    { kind: 'text', text: ' ' },
    { kind: 'var_x', text: 'x' },
    { kind: 'text', text: ' + 7' },
  ]);

  assert.deepEqual(tokenizeMathExpression('x × x = x²'), [
    { kind: 'var_x', text: 'x' },
    { kind: 'text', text: ' ' },
    { kind: 'mul', text: '×' },
    { kind: 'text', text: ' ' },
    { kind: 'var_x', text: 'x' },
    { kind: 'text', text: ' = ' },
    { kind: 'var_x', text: 'x' },
    { kind: 'text', text: '²' },
  ]);
});

test('recognizes x in algebraic products like ax, 3xy, −2x², and (x − 4)(x + 2)', () => {
  const tokens1 = tokenizeMathExpression('ax + bx = (a + b)x');
  assert.equal(tokens1.filter((t) => t.kind === 'var_x').length, 3);

  const tokens2 = tokenizeMathExpression('3xy − 2x²');
  assert.equal(tokens2.filter((t) => t.kind === 'var_x').length, 2);

  const tokens3 = tokenizeMathExpression('(x − 4)(x + 2)');
  assert.equal(tokens3.filter((t) => t.kind === 'var_x').length, 2);
});

test('does not convert x inside French words like faux, deux, exemples, mixtes', () => {
  const tokens = tokenizeMathExpression('Faux : deux exemples mixtes pour 3 × x');
  const varXTokens = tokens.filter((t) => t.kind === 'var_x');
  assert.equal(varXTokens.length, 1);
  assert.equal(tokens.filter((t) => t.kind === 'mul').length, 1);
});
