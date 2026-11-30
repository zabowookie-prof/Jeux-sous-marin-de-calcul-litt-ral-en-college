export type MathTokenKind = 'text' | 'var_x' | 'mul';

export interface MathToken {
  kind: MathTokenKind;
  text: string;
}

const FRENCH_PRECEDING_WORD_CHARS = /[eiouéèêîôû]/i;
const FRENCH_FOLLOWING_WORD_CHARS = /[a-wéèêàùîôû]/i;

/**
 * Splits an algebraic expression (or math phrase) into segments so that
 * mathematical variable `x` can be rendered in cursive with a distinct color,
 * clearly separated from the upright multiplication sign `×`.
 * Avoids transforming `x` inside French words like "faux", "deux", "mixtes", "exemples".
 */
export function tokenizeMathExpression(input: string): MathToken[] {
  const tokens: MathToken[] = [];
  let buffer = '';

  const flush = () => {
    if (buffer.length > 0) {
      tokens.push({ kind: 'text', text: buffer });
      buffer = '';
    }
  };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (ch === '×') {
      flush();
      tokens.push({ kind: 'mul', text: '×' });
      continue;
    }

    if (ch === 'x') {
      const prev = i > 0 ? input[i - 1] : '';
      const next = i + 1 < input.length ? input[i + 1] : '';
      const looksLikeFrenchWord =
        (prev !== '' && FRENCH_PRECEDING_WORD_CHARS.test(prev)) ||
        (next !== '' && FRENCH_FOLLOWING_WORD_CHARS.test(next));

      if (!looksLikeFrenchWord) {
        flush();
        tokens.push({ kind: 'var_x', text: 'x' });
        continue;
      }
    }

    buffer += ch;
  }

  flush();
  return tokens;
}
