import type { AlgebraQuestion, FreePracticeGrade, SkillCategory } from './types';

export type Rng = () => number;

export function createSeededRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function pickNonZero(rng: Rng, min: number, max: number): number {
  let v = 0;
  while (v === 0) {
    v = randInt(rng, min, max);
  }
  return v;
}

const MINUS = '−';

/** Formats a polynomial a*v² + b*v + c cleanly using typographic minus `−`. */
export function formatPoly(a: number, b: number, c: number, variable = 'x'): string {
  const parts: string[] = [];

  const pushTerm = (coeff: number, suffix: string) => {
    if (coeff === 0) return;
    const abs = Math.abs(coeff);
    const isFirst = parts.length === 0;
    const signStr = coeff < 0 ? (isFirst ? MINUS : ` ${MINUS} `) : isFirst ? '' : ' + ';
    let body = '';
    if (suffix === '') {
      body = String(abs);
    } else if (abs === 1) {
      body = suffix;
    } else {
      body = `${abs}${suffix}`;
    }
    parts.push(`${signStr}${body}`);
  };

  pushTerm(a, `${variable}²`);
  pushTerm(b, variable);
  pushTerm(c, '');

  return parts.length === 0 ? '0' : parts.join('');
}

/** Formats a linear combination of x and y: ax + by + c */
export function formatTwoVar(ax: number, by: number, c = 0): string {
  const parts: string[] = [];
  const pushTerm = (coeff: number, suffix: string) => {
    if (coeff === 0) return;
    const abs = Math.abs(coeff);
    const isFirst = parts.length === 0;
    const signStr = coeff < 0 ? (isFirst ? MINUS : ` ${MINUS} `) : isFirst ? '' : ' + ';
    const body = suffix === '' ? String(abs) : abs === 1 ? suffix : `${abs}${suffix}`;
    parts.push(`${signStr}${body}`);
  };
  pushTerm(ax, 'x');
  pushTerm(by, 'y');
  pushTerm(c, '');
  return parts.length === 0 ? '0' : parts.join('');
}

function fmtSignedNum(n: number): string {
  return n < 0 ? `${MINUS}${Math.abs(n)}` : String(n);
}

function fmtParenFactor(n: number): string {
  return n < 0 ? `(${MINUS}${Math.abs(n)})` : String(n);
}

function fmtAddConst(n: number): string {
  return n < 0 ? ` ${MINUS} ${Math.abs(n)}` : ` + ${n}`;
}

function fmtLinearInside(a: number, b: number, variable = 'x'): string {
  return formatPoly(0, a, b, variable);
}

function buildUniqueChoices(
  rng: Rng,
  correct: string,
  candidates: string[],
  fallbackPool: string[]
): { choices: [string, string, string, string]; correctIndex: number } {
  const distractors: string[] = [];
  for (const cand of [...candidates, ...fallbackPool]) {
    if (cand && cand !== correct && !distractors.includes(cand)) {
      distractors.push(cand);
    }
    if (distractors.length === 3) break;
  }
  let guard = 1;
  while (distractors.length < 3) {
    const extra = `${guard}x + ${guard + 1}`;
    if (extra !== correct && !distractors.includes(extra)) {
      distractors.push(extra);
    }
    guard += 1;
  }

  const all = [correct, distractors[0], distractors[1], distractors[2]];
  // Fisher-Yates shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const correctIndex = all.indexOf(correct);
  return {
    choices: [all[0], all[1], all[2], all[3]],
    correctIndex,
  };
}

let questionCounter = 0;
function nextQuestionId(stageId: number): string {
  questionCounter += 1;
  return `q-${stageId}-${questionCounter}`;
}

/** Stage 0 — 5ème Facile : Simplification d'écriture (entiers positifs) */
function generateStage0(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 5);
  const id = nextQuestionId(0);

  if (template === 0) {
    // a × x + b × y or a × x + c
    const a = randInt(rng, 2, 9);
    const c = randInt(rng, 2, 9);
    const prompt = `${a} × x + ${c}`;
    const correct = `${a}x + ${c}`;
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [`${a + c}x`, `${a}x${c}`, `${a * c}x`],
      [`${a} + ${c}x`, `${a}x² + ${c}`, `${a + 1}x + ${c}`]
    );
    return {
      id,
      stageId: 0,
      grade: '5ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Supprimer × devant une lettre',
      ruleFormula: 'a × x = ax',
      explanation: `On supprime le signe × devant x : ${a} × x s'écrit ${a}x. On ne peut pas additionner ${a}x et ${c}.`,
      evalPrompt: (x) => a * x + c,
      evalCorrect: (x) => a * x + c,
    };
  }

  if (template === 1) {
    // a × x × b -> (ab)x
    const a = randInt(rng, 2, 7);
    const b = randInt(rng, 2, 6);
    const prod = a * b;
    const prompt = `${a} × x × ${b}`;
    const correct = `${prod}x`;
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [`${a + b}x`, `${prod}x²`, `${a}x + ${b}`],
      [`${prod + 1}x`, `${a}${b}x`, `${prod} + x`]
    );
    return {
      id,
      stageId: 0,
      grade: '5ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Multiplier les nombres entre eux',
      ruleFormula: 'a × x × b = (a × b)x',
      explanation: `Dans un produit, on peut regrouper les nombres : ${a} × ${b} = ${prod}, donc ${prod}x.`,
      evalPrompt: (x) => a * x * b,
      evalCorrect: (x) => prod * x,
    };
  }

  if (template === 2) {
    // a × x × x -> ax²
    const a = randInt(rng, 2, 8);
    const prompt = `${a} × x × x`;
    const correct = `${a}x²`;
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [`${a * 2}x`, `${a}x + x`, `${a + 2}x`],
      [`${a}x³`, `2${a}x`, `${a}²x`]
    );
    return {
      id,
      stageId: 0,
      grade: '5ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Carré d’une lettre',
      ruleFormula: 'x × x = x²',
      explanation: `x × x se note x² (et non 2x). Ainsi ${a} × x × x = ${a}x².`,
      evalPrompt: (x) => a * x * x,
      evalCorrect: (x) => a * x * x,
    };
  }

  if (template === 3) {
    // 1 × x + b × y  or  0 × x + b × y
    const useZero = rng() < 0.45;
    const b = randInt(rng, 2, 8);
    if (useZero) {
      const prompt = `0 × x + ${b} × y`;
      const correct = `${b}y`;
      const { choices, correctIndex } = buildUniqueChoices(
        rng,
        correct,
        [`x + ${b}y`, `${b}xy`, `0x + ${b} + y`],
        [`${b}x + y`, `0`, `${b + 1}y`]
      );
      return {
        id,
        stageId: 0,
        grade: '5ème',
        skill: 'simplification',
        verb: 'Simplifier',
        promptExpression: prompt,
        choices,
        correctIndex,
        correctExpression: correct,
        ruleTitle: 'Produit par 0',
        ruleFormula: '0 × x = 0',
        explanation: `0 × x vaut 0 et disparaît ; il reste uniquement ${b} × y = ${b}y.`,
        evalPrompt: (x, y = 3) => 0 * x + b * y,
        evalCorrect: (_x, y = 3) => b * y,
      };
    } else {
      const prompt = `1 × x + ${b} × y`;
      const correct = `x + ${b}y`;
      const { choices, correctIndex } = buildUniqueChoices(
        rng,
        correct,
        [`${b + 1}xy`, `1x + ${b}y`, `${b}xy`],
        [`x + y + ${b}`, `${b}x + y`, `x² + ${b}y`]
      );
      return {
        id,
        stageId: 0,
        grade: '5ème',
        skill: 'simplification',
        verb: 'Simplifier',
        promptExpression: prompt,
        choices,
        correctIndex,
        correctExpression: correct,
        ruleTitle: 'Facteur 1 inutile',
        ruleFormula: '1 × x = x',
        explanation: `1 × x s'écrit simplement x, et ${b} × y s'écrit ${b}y.`,
        evalPrompt: (x, y = 3) => 1 * x + b * y,
        evalCorrect: (x, y = 3) => x + b * y,
      };
    }
  }

  if (template === 4) {
    // a × (x + b) -> a(x + b)
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 1, 8);
    const prompt = `${a} × (x + ${b})`;
    const correct = `${a}(x + ${b})`;
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [`${a}x + ${b}`, `${a + b}x`, `(${a} + x)${b}`],
      [`${a}x + ${a + b}`, `${a * b}x`, `x + ${a * b}`]
    );
    return {
      id,
      stageId: 0,
      grade: '5ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Supprimer × devant une parenthèse',
      ruleFormula: 'k × (a + b) = k(a + b)',
      explanation: `Le signe × placé devant une parenthèse peut être supprimé : ${a} × (x + ${b}) = ${a}(x + ${b}).`,
      evalPrompt: (x) => a * (x + b),
      evalCorrect: (x) => a * (x + b),
    };
  }

  // template 5: x × x × x + a × x
  const a = randInt(rng, 2, 7);
  const prompt = `x × x × x + ${a} × x`;
  const correct = `x³ + ${a}x`;
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [`3x + ${a}x`, `${a + 3}x`, `x² + ${a}x`],
    [`${a}x⁴`, `3x³ + ${a}x`, `${a}x³`]
  );
  return {
    id,
    stageId: 0,
    grade: '5ème',
    skill: 'simplification',
    verb: 'Simplifier',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Cube d’une lettre',
    ruleFormula: 'x × x × x = x³',
    explanation: `x multiplié 3 fois par lui-même s'écrit x³ (et non 3x).`,
    evalPrompt: (x) => x * x * x + a * x,
    evalCorrect: (x) => x * x * x + a * x,
  };
}

/** Stage 1 — 5ème Facile : Réduction d'expressions (entiers positifs) */
function generateStage1(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 3);
  const id = nextQuestionId(1);

  if (template === 0) {
    // ax + c1 + bx + c2
    const a = randInt(rng, 2, 7);
    const b = randInt(rng, 2, 7);
    const c1 = randInt(rng, 1, 8);
    const c2 = randInt(rng, 1, 8);
    const sumX = a + b;
    const sumC = c1 + c2;
    const prompt = `${a}x + ${c1} + ${b}x + ${c2}`;
    const correct = formatPoly(0, sumX, sumC);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        `${sumX + sumC}x`,
        formatPoly(0, a * b, sumC),
        formatPoly(sumX, 0, sumC),
      ],
      [
        formatPoly(0, sumX, c1 * c2),
        formatPoly(0, sumX + 1, sumC),
        formatPoly(0, sumX, sumC + 2),
      ]
    );
    return {
      id,
      stageId: 1,
      grade: '5ème',
      skill: 'reduction',
      verb: 'Réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Regrouper par famille',
      ruleFormula: 'ax + bx = (a + b)x',
      explanation: `On regroupe les x ensemble (${a}x + ${b}x = ${sumX}x) et les nombres ensemble (${c1} + ${c2} = ${sumC}).`,
      evalPrompt: (x) => a * x + c1 + b * x + c2,
      evalCorrect: (x) => sumX * x + sumC,
    };
  }

  if (template === 1) {
    // ax² + bx + cx² + dx (all positive)
    const a = randInt(rng, 1, 5);
    const c = randInt(rng, 1, 5);
    const b = randInt(rng, 2, 6);
    const d = randInt(rng, 1, 5);
    const sumX2 = a + c;
    const sumX = b + d;
    const tA = a === 1 ? 'x²' : `${a}x²`;
    const tC = c === 1 ? 'x²' : `${c}x²`;
    const tD = d === 1 ? 'x' : `${d}x`;
    const prompt = `${tA} + ${b}x + ${tC} + ${tD}`;
    const correct = formatPoly(sumX2, sumX, 0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        `${sumX2 + sumX}x²`,
        `${sumX2 + sumX}x³`,
        formatPoly(sumX2, b, d),
      ],
      [
        formatPoly(sumX, sumX2, 0),
        formatPoly(sumX2 + 1, sumX, 0),
        `${sumX2 + sumX}x`,
      ]
    );
    return {
      id,
      stageId: 1,
      grade: '5ème',
      skill: 'reduction',
      verb: 'Réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Séparer les x² et les x',
      ruleFormula: 'ax² + cx² = (a + c)x²',
      explanation: `Les x² et les x ne sont pas de la même famille : ${tA} + ${tC} = ${sumX2}x² et ${b}x + ${tD} = ${sumX}x.`,
      evalPrompt: (x) => a * x * x + b * x + c * x * x + d * x,
      evalCorrect: (x) => sumX2 * x * x + sumX * x,
    };
  }

  if (template === 2) {
    // ax − bx + c with a > b (stays positive in 5ème!)
    const b = randInt(rng, 1, 5);
    const diff = randInt(rng, 1, 6);
    const a = b + diff;
    const c1 = randInt(rng, 4, 10);
    const c2 = randInt(rng, 1, c1 - 1);
    const diffC = c1 - c2;
    const tB = b === 1 ? 'x' : `${b}x`;
    const prompt = `${a}x + ${c1} ${MINUS} ${tB} ${MINUS} ${c2}`;
    const correct = formatPoly(0, diff, diffC);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, a + b, diffC),
        formatPoly(0, diff, c1 + c2),
        `${diff + diffC}x`,
      ],
      [
        formatPoly(0, diff + 1, diffC),
        formatPoly(0, diff, Math.max(1, diffC - 1)),
        formatPoly(0, a, diffC),
      ]
    );
    return {
      id,
      stageId: 1,
      grade: '5ème',
      skill: 'reduction',
      verb: 'Réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Soustraire des termes semblables',
      ruleFormula: 'ax − bx = (a − b)x',
      explanation: `${a}x − ${tB} = ${formatPoly(0, diff, 0)} et ${c1} − ${c2} = ${diffC}.`,
      evalPrompt: (x) => a * x + c1 - b * x - c2,
      evalCorrect: (x) => diff * x + diffC,
    };
  }

  // template 3: ax + by + cx + dy
  const ax = randInt(rng, 2, 6);
  const cx = randInt(rng, 1, 5);
  const by = randInt(rng, 1, 5);
  const dy = randInt(rng, 2, 6);
  const sumX = ax + cx;
  const sumY = by + dy;
  const tCx = cx === 1 ? 'x' : `${cx}x`;
  const tBy = by === 1 ? 'y' : `${by}y`;
  const prompt = `${ax}x + ${tBy} + ${tCx} + ${dy}y`;
  const correct = formatTwoVar(sumX, sumY);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [
      `${sumX + sumY}xy`,
      formatTwoVar(sumY, sumX),
      `${sumX}x² + ${sumY}y²`,
    ],
    [
      formatTwoVar(sumX + 1, sumY),
      formatTwoVar(ax * cx, sumY),
      `${sumX + sumY}x + y`,
    ]
  );
  return {
    id,
    stageId: 1,
    grade: '5ème',
    skill: 'reduction',
    verb: 'Réduire',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Ne pas mélanger x et y',
    ruleFormula: 'ax + cx + by + dy = (a+c)x + (b+d)y',
    explanation: `On regroupe les x (${ax}x + ${tCx} = ${sumX}x) et les y (${tBy} + ${dy}y = ${sumY}y) séparément.`,
    evalPrompt: (x, y = 3) => ax * x + by * y + cx * x + dy * y,
    evalCorrect: (x, y = 3) => sumX * x + sumY * y,
  };
}

/** Stage 2 — 5ème Facile : Distributivité simple k(a ± b) avec entiers positifs */
function generateStage2(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 2);
  const id = nextQuestionId(2);

  if (template === 0) {
    // k(ax + b)
    const k = randInt(rng, 2, 7);
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 2, 8);
    const inside = fmtLinearInside(a, b);
    const prompt = `${k}(${inside})`;
    const correct = formatPoly(0, k * a, k * b);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, k * a, b), // forgot to distribute to b!
        formatPoly(0, k + a, k + b), // added instead of multiplied
        `${k * a + k * b}x`, // merged x and constant
      ],
      [
        formatPoly(0, a, k * b),
        formatPoly(0, k * a, k * b + k),
        formatPoly(0, k * a + b, 0),
      ]
    );
    return {
      id,
      stageId: 2,
      grade: '5ème',
      skill: 'developpement',
      verb: 'Développer',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Distributivité simple',
      ruleFormula: 'k(a + b) = ka + kb',
      explanation: `On multiplie ${k} par chaque terme : ${k} × ${a === 1 ? 'x' : `${a}x`} = ${k * a}x et ${k} × ${b} = ${k * b}.`,
      evalPrompt: (x) => k * (a * x + b),
      evalCorrect: (x) => k * a * x + k * b,
    };
  }

  if (template === 1) {
    // k(ax − b) with k > 0, a >= 1, b >= 1
    const k = randInt(rng, 2, 6);
    const a = randInt(rng, 2, 5);
    const b = randInt(rng, 1, 7);
    const prompt = `${k}(${a}x ${MINUS} ${b})`;
    const correct = formatPoly(0, k * a, -(k * b));
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, k * a, -b), // forgot to multiply b
        formatPoly(0, k * a, k * b), // wrong sign + instead of −
        formatPoly(0, k + a, -(k + b)),
      ],
      [
        formatPoly(0, k * a - k * b, 0),
        formatPoly(0, k * a, -(k * b + 1)),
        formatPoly(0, a, -(k * b)),
      ]
    );
    return {
      id,
      stageId: 2,
      grade: '5ème',
      skill: 'developpement',
      verb: 'Développer',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Distributivité avec soustraction',
      ruleFormula: 'k(a − b) = ka − kb',
      explanation: `On distribue ${k} sur les deux termes : ${k} × ${a}x = ${k * a}x et ${k} × (−${b}) = −${k * b}.`,
      evalPrompt: (x) => k * (a * x - b),
      evalCorrect: (x) => k * a * x - k * b,
    };
  }

  // template 2: x(ax + b) or kx(x + b)
  const k = randInt(rng, 1, 4);
  const a = randInt(rng, 1, 4);
  const b = randInt(rng, 2, 7);
  const front = k === 1 ? 'x' : `${k}x`;
  const inside = fmtLinearInside(a, b);
  const prompt = `${front}(${inside})`;
  const correct = formatPoly(k * a, k * b, 0);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [
      formatPoly(0, k * a, k * b), // forgot x * x = x²
      formatPoly(k * a, 0, b), // forgot x on second term
      `${k * a + k * b}x²`,
    ],
    [
      formatPoly(k + a, k * b, 0),
      formatPoly(k * a, b, 0),
      formatPoly(k * a, k * b + 1, 0),
    ]
  );
  return {
    id,
    stageId: 2,
    grade: '5ème',
    skill: 'developpement',
    verb: 'Développer',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Distribuer un facteur en x',
    ruleFormula: 'x(ax + b) = ax² + bx',
    explanation: `${front} × ${a === 1 ? 'x' : `${a}x`} = ${k * a === 1 ? '' : k * a}x² et ${front} × ${b} = ${k * b}x.`,
    evalPrompt: (x) => k * x * (a * x + b),
    evalCorrect: (x) => k * a * x * x + k * b * x,
  };
}

/** Stage 3 — 4ème Avancé : Simplification & réduction avec nombres relatifs */
function generateStage3(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 2);
  const id = nextQuestionId(3);

  if (template === 0) {
    // Signed product: (−a) × (−bx) or (−a) × bx
    const a = -randInt(rng, 2, 7);
    const b = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const prod = a * b;
    const bStr = b < 0 ? `(${MINUS}${Math.abs(b)}x)` : `${b}x`;
    const prompt = `${fmtParenFactor(a)} × ${bStr}`;
    const correct = formatPoly(0, prod, 0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, -prod, 0), // sign error!
        formatPoly(0, a + b, 0), // added instead of multiplied
        formatPoly(prod, 0, 0), // spurious x²
      ],
      [
        formatPoly(0, prod + 2, 0),
        formatPoly(0, -a + b, 0),
        `${prod}`,
      ]
    );
    const signRule = b < 0 ? '− × − donne +' : '− × + donne −';
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Produit de nombres relatifs',
      ruleFormula: '(−a) × (−b) = +ab  ·  (−a) × b = −ab',
      explanation: `Règle des signes (${signRule}) : ${fmtSignedNum(a)} × ${fmtSignedNum(b)} = ${fmtSignedNum(prod)}, donc ${correct}.`,
      evalPrompt: (x) => a * (b * x),
      evalCorrect: (x) => prod * x,
    };
  }

  if (template === 1) {
    // Signed reduction: ax + c1 + bx + c2 with negative result(s)
    const a = pickNonZero(rng, -6, 6);
    let b = pickNonZero(rng, -8, -2);
    if (a + b === 0) b -= 1;
    const c1 = pickNonZero(rng, -7, 7);
    let c2 = pickNonZero(rng, -8, 6);
    if (c1 + c2 === 0) c2 -= 2;

    const sumX = a + b;
    const sumC = c1 + c2;
    const termA = formatPoly(0, a, 0);
    const termB = b < 0 ? ` ${MINUS} ${Math.abs(b) === 1 ? 'x' : `${Math.abs(b)}x`}` : ` + ${b === 1 ? 'x' : `${b}x`}`;
    const prompt = `${termA}${fmtAddConst(c1)}${termB}${fmtAddConst(c2)}`;
    const correct = formatPoly(0, sumX, sumC);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, Math.abs(a) + Math.abs(b), sumC),
        formatPoly(0, sumX, -sumC),
        formatPoly(0, -sumX, sumC),
      ],
      [
        formatPoly(0, a - b, c1 - c2),
        formatPoly(0, sumX + sumC, 0),
        formatPoly(0, sumX, sumC + 2),
      ]
    );
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'reduction',
      verb: 'Réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Réduire avec des relatifs',
      ruleFormula: 'ax − bx = (a − b)x',
      explanation: `En x : ${fmtSignedNum(a)} + (${fmtSignedNum(b)}) = ${fmtSignedNum(sumX)}. En nombres : ${fmtSignedNum(c1)} + (${fmtSignedNum(c2)}) = ${fmtSignedNum(sumC)}.`,
      evalPrompt: (x) => a * x + c1 + b * x + c2,
      evalCorrect: (x) => sumX * x + sumC,
    };
  }

  // template 2: x² and x reduction with negatives
  const a2 = randInt(rng, 1, 5);
  let b2 = -randInt(rng, 2, 7);
  if (a2 + b2 === 0) b2 -= 1;
  const a1 = pickNonZero(rng, -5, 5);
  let b1 = pickNonZero(rng, -5, 5);
  if (a1 + b1 === 0) b1 = a1 > 0 ? -a1 - 1 : -a1 + 1;

  const sum2 = a2 + b2;
  const sum1 = a1 + b1;
  const tA2 = a2 === 1 ? 'x²' : `${a2}x²`;
  const tA1 = a1 < 0 ? ` ${MINUS} ${Math.abs(a1) === 1 ? 'x' : `${Math.abs(a1)}x`}` : ` + ${a1 === 1 ? 'x' : `${a1}x`}`;
  const tB2 = ` ${MINUS} ${Math.abs(b2)}x²`;
  const tB1 = b1 < 0 ? ` ${MINUS} ${Math.abs(b1) === 1 ? 'x' : `${Math.abs(b1)}x`}` : ` + ${b1 === 1 ? 'x' : `${b1}x`}`;
  const prompt = `${tA2}${tA1}${tB2}${tB1}`;
  const correct = formatPoly(sum2, sum1, 0);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [
      formatPoly(-sum2, sum1, 0),
      formatPoly(sum2, -sum1, 0),
      formatPoly(sum2 + sum1, 0, 0),
    ],
    [
      formatPoly(a2 - b2, sum1, 0),
      formatPoly(sum2, a1 - b1, 0),
      formatPoly(sum2, sum1 + 1, 0),
    ]
  );
  return {
    id,
    stageId: 3,
    grade: '4ème',
    skill: 'reduction',
    verb: 'Réduire',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Réduire x² et x avec relatifs',
    ruleFormula: 'ax² − bx² = (a − b)x²',
    explanation: `En x² : ${a2} − ${Math.abs(b2)} = ${fmtSignedNum(sum2)}. En x : ${fmtSignedNum(a1)} + (${fmtSignedNum(b1)}) = ${fmtSignedNum(sum1)}.`,
    evalPrompt: (x) => a2 * x * x + a1 * x + b2 * x * x + b1 * x,
    evalCorrect: (x) => sum2 * x * x + sum1 * x,
  };
}

/** Stage 4 — 4ème Avancé : Suppression de parenthèses & distributivité avec facteur négatif */
function generateStage4(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 2);
  const id = nextQuestionId(4);

  if (template === 0) {
    // −k(ax − b) or −k(ax + b)
    const k = -randInt(rng, 2, 6);
    const a = randInt(rng, 1, 4);
    const b = pick(rng, [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const inside = fmtLinearInside(a, b);
    const prompt = `${fmtSignedNum(k)}(${inside})`;
    const cX = k * a;
    const c0 = k * b;
    const correct = formatPoly(0, cX, c0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, cX, -c0), // classic sign mistake on 2nd term!
        formatPoly(0, cX, b), // forgot to distribute k to b
        formatPoly(0, -cX, c0),
      ],
      [
        formatPoly(0, k + a, k + b),
        formatPoly(0, cX, c0 - 2),
        formatPoly(0, cX + c0, 0),
      ]
    );
    return {
      id,
      stageId: 4,
      grade: '4ème',
      skill: 'developpement',
      verb: 'Développer',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Facteur négatif devant une parenthèse',
      ruleFormula: '−k(a − b) = −ka + kb',
      explanation: `On multiplie par ${fmtSignedNum(k)} chaque terme : (${fmtSignedNum(k)}) × ${a === 1 ? 'x' : `${a}x`} = ${cX}x et (${fmtSignedNum(k)}) × (${fmtSignedNum(b)}) = ${c0 >= 0 ? `+${c0}` : fmtSignedNum(c0)}.`,
      evalPrompt: (x) => k * (a * x + b),
      evalCorrect: (x) => cX * x + c0,
    };
  }

  if (template === 1) {
    // mx − (ax ± b) — sign before parentheses!
    const m = randInt(rng, 2, 8);
    let a = randInt(rng, 1, 6);
    if (m === a) a += 1;
    const b = pick(rng, [-7, -5, -4, -3, -2, 2, 3, 4, 5, 7]);
    const inside = fmtLinearInside(a, b);
    const prompt = `${m}x ${MINUS} (${inside})`;
    const resX = m - a;
    const resC = -b;
    const correct = formatPoly(0, resX, resC);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, resX, b), // forgot to flip sign of b!
        formatPoly(0, m + a, resC),
        formatPoly(0, m + a, b),
      ],
      [
        formatPoly(0, -resX, resC),
        formatPoly(0, resX, 0),
        formatPoly(0, resX + 1, resC),
      ]
    );
    return {
      id,
      stageId: 4,
      grade: '4ème',
      skill: 'developpement',
      verb: 'Supprimer ( ) et réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Signe − devant une parenthèse',
      ruleFormula: '−(a − b) = −a + b',
      explanation: `Le signe − devant (${inside}) inverse tous ses signes : ${m}x ${formatPoly(0, -a, -b).startsWith(MINUS) ? `${MINUS} ${formatPoly(0, -a, -b).slice(1)}` : `+ ${formatPoly(0, -a, -b)}`} = ${correct}.`,
      evalPrompt: (x) => m * x - (a * x + b),
      evalCorrect: (x) => resX * x + resC,
    };
  }

  // template 2: −kx(ax − b)
  const k = -randInt(rng, 1, 3);
  const a = randInt(rng, 1, 3);
  const b = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5]);
  const front = k === -1 ? `${MINUS}x` : `${MINUS}${Math.abs(k)}x`;
  const inside = fmtLinearInside(a, b);
  const prompt = `${front}(${inside})`;
  const c2 = k * a;
  const c1 = k * b;
  const correct = formatPoly(c2, c1, 0);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [
      formatPoly(c2, -c1, 0), // sign error on second term
      formatPoly(0, c2, c1), // forgot x²
      formatPoly(-c2, c1, 0),
    ],
    [
      formatPoly(c2, 0, c1),
      formatPoly(c2 + c1, 0, 0),
      formatPoly(c2, c1 + 1, 0),
    ]
  );
  return {
    id,
    stageId: 4,
    grade: '4ème',
    skill: 'developpement',
    verb: 'Développer',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Facteur −kx devant une parenthèse',
    ruleFormula: '−x(ax − b) = −ax² + bx',
    explanation: `(${front}) × (${a === 1 ? 'x' : `${a}x`}) = ${formatPoly(c2, 0, 0)} et (${front}) × (${fmtSignedNum(b)}) = ${c1 >= 0 ? `+${c1}x` : `${fmtSignedNum(c1)}x`}.`,
    evalPrompt: (x) => k * x * (a * x + b),
    evalCorrect: (x) => c2 * x * x + c1 * x,
  };
}

/** Stage 5 — 4ème Avancé : Double distributivité (ax + b)(cx + d) & expressions mixtes */
function generateStage5(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 2);
  const id = nextQuestionId(5);

  if (template === 0 || template === 1) {
    // (a*x + b)(x + d) with signed b and d
    const a = template === 0 ? 1 : randInt(rng, 2, 3);
    const b = pickNonZero(rng, -5, 5);
    let d = pickNonZero(rng, -5, 5);
    if (a * d + b === 0) d = d > 0 ? d + 1 : d - 1;

    const left = fmtLinearInside(a, b);
    const right = fmtLinearInside(1, d);
    const prompt = `(${left})(${right})`;
    const c2 = a;
    const c1 = a * d + b;
    const c0 = b * d;
    const correct = formatPoly(c2, c1, c0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(c2, 0, c0), // classic error: (x+b)(x+d) = x² + bd (forgot cross terms!)
        formatPoly(c2, c1, -c0), // sign error on constant
        formatPoly(c2, a * d - b, c0), // sign error on middle term
      ],
      [
        formatPoly(c2, b + d, c0),
        formatPoly(c2, c1 + 1, c0),
        formatPoly(c2, -c1, c0),
      ]
    );
    return {
      id,
      stageId: 5,
      grade: '4ème',
      skill: 'developpement',
      verb: 'Développer et réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Double distributivité',
      ruleFormula: '(a + b)(c + d) = ac + ad + bc + bd',
      explanation: `On développe les 4 produits : ${formatPoly(c2, 0, 0)} + (${fmtSignedNum(a * d)}x) + (${fmtSignedNum(b)}x) + (${fmtSignedNum(c0)}) = ${correct}.`,
      evalPrompt: (x) => (a * x + b) * (x + d),
      evalCorrect: (x) => c2 * x * x + c1 * x + c0,
    };
  }

  // template 2: k1(a1 x + b1) − k2(a2 x + b2)
  const k1 = randInt(rng, 2, 4);
  const a1 = randInt(rng, 1, 3);
  const b1 = pickNonZero(rng, -4, 4);
  const k2 = randInt(rng, 2, 4);
  const a2 = randInt(rng, 1, 3);
  const b2 = pickNonZero(rng, -4, 4);

  const resX = k1 * a1 - k2 * a2;
  const resC = k1 * b1 - k2 * b2;
  // Avoid trivial 0 result
  const finalB2 = resX === 0 && resC === 0 ? b2 + 1 : b2;
  const finalResC = k1 * b1 - k2 * finalB2;

  const p1 = fmtLinearInside(a1, b1);
  const p2 = fmtLinearInside(a2, finalB2);
  const prompt = `${k1}(${p1}) ${MINUS} ${k2}(${p2})`;
  const correct = formatPoly(0, resX, finalResC);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [
      formatPoly(0, resX, k1 * b1 + k2 * finalB2), // forgot − on 2nd constant
      formatPoly(0, k1 * a1 + k2 * a2, finalResC), // added x terms instead of subtracting
      formatPoly(0, resX, -finalResC),
    ],
    [
      formatPoly(0, resX + 1, finalResC),
      formatPoly(0, resX, finalResC + 2),
      formatPoly(0, resX - 1, finalResC),
    ]
  );
  return {
    id,
    stageId: 5,
    grade: '4ème',
    skill: 'developpement',
    verb: 'Développer et réduire',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Développer puis réduire',
    ruleFormula: 'k(a + b) − m(c + d) = ka + kb − mc − md',
    explanation: `${formatPoly(0, k1 * a1, k1 * b1)} puis ${formatPoly(0, -k2 * a2, -k2 * finalB2)}, ce qui réduit à ${correct}.`,
    evalPrompt: (x) => k1 * (a1 * x + b1) - k2 * (a2 * x + finalB2),
    evalCorrect: (x) => resX * x + finalResC,
  };
}

/** Dedicated 4ème Simplification generator with signed numbers (relatifs) */
function generate4emeSimplification(rng: Rng): AlgebraQuestion {
  const template = randInt(rng, 0, 2);
  const id = nextQuestionId(3);

  if (template === 0) {
    // (−a) × (−bx) or (−a) × bx
    const a = -randInt(rng, 2, 7);
    const b = pick(rng, [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const prod = a * b;
    const bStr = b < 0 ? `(${MINUS}${Math.abs(b)}x)` : `${b}x`;
    const prompt = `${fmtParenFactor(a)} × ${bStr}`;
    const correct = formatPoly(0, prod, 0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [formatPoly(0, -prod, 0), formatPoly(0, a + b, 0), formatPoly(prod, 0, 0)],
      [formatPoly(0, prod + 2, 0), formatPoly(0, -a + b, 0), `${prod}`]
    );
    const signRule = b < 0 ? '− × − donne +' : '− × + donne −';
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Produit de nombres relatifs',
      ruleFormula: '(−a) × (−b) = +ab  ·  (−a) × b = −ab',
      explanation: `Règle des signes (${signRule}) : ${fmtSignedNum(a)} × ${fmtSignedNum(b)} = ${fmtSignedNum(prod)}, donc ${correct}.`,
      evalPrompt: (x) => a * (b * x),
      evalCorrect: (x) => prod * x,
    };
  }

  if (template === 1) {
    // (−a) × x × (−b) or (−a) × x × b
    const a = -randInt(rng, 2, 6);
    const b = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
    const prod = a * b;
    const prompt = `${fmtParenFactor(a)} × x × ${fmtParenFactor(b)}`;
    const correct = formatPoly(0, prod, 0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [formatPoly(0, -prod, 0), formatPoly(0, a + b, 0), formatPoly(prod, 0, 0)],
      [formatPoly(0, prod - 1, 0), formatPoly(0, -a - b, 0), `${prod}`]
    );
    const signRule = b < 0 ? '− × − donne +' : '− × + donne −';
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Regrouper des facteurs relatifs',
      ruleFormula: '(−a) × x × (−b) = abx',
      explanation: `On multiplie d'abord les nombres (${signRule}) : ${fmtSignedNum(a)} × ${fmtSignedNum(b)} = ${fmtSignedNum(prod)}, donc ${correct}.`,
      evalPrompt: (x) => a * x * b,
      evalCorrect: (x) => prod * x,
    };
  }

  // template 2: (−a) × x × x -> −ax²  OR  (−1) × x + b × y -> −x + by
  if (rng() < 0.5) {
    const a = -randInt(rng, 2, 7);
    const prompt = `${fmtParenFactor(a)} × x × x`;
    const correct = formatPoly(a, 0, 0);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [formatPoly(-a, 0, 0), formatPoly(0, a * 2, 0), formatPoly(0, a, 0)],
      [formatPoly(a - 1, 0, 0), `${a}x³`, `${Math.abs(a)}x²`]
    );
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'simplification',
      verb: 'Simplifier',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Carré avec facteur négatif',
      ruleFormula: '(−a) × x × x = −ax²',
      explanation: `x × x s'écrit x², donc (${fmtSignedNum(a)}) × x × x = ${correct}.`,
      evalPrompt: (x) => a * x * x,
      evalCorrect: (x) => a * x * x,
    };
  }

  const b = randInt(rng, 2, 7);
  const prompt = `(${MINUS}1) × x + ${b} × y`;
  const correct = formatTwoVar(-1, b);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [`${b - 1}xy`, formatTwoVar(1, b), `${MINUS}1x + ${b}y`],
    [formatTwoVar(-1, -b), `${MINUS}${b}xy`, `${MINUS}x ${MINUS} ${b}y`]
  );
  return {
    id,
    stageId: 3,
    grade: '4ème',
    skill: 'simplification',
    verb: 'Simplifier',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Facteur −1 devant une lettre',
    ruleFormula: '(−1) × x = −x',
    explanation: `On n'écrit pas le 1 devant la lettre : (−1) × x s'écrit simplement −x, donc ${correct}.`,
    evalPrompt: (x, y = 3) => -1 * x + b * y,
    evalCorrect: (x, y = 3) => -x + b * y,
  };
}

/** Dedicated 4ème Reduction generator with signed numbers (relatifs) */
function generate4emeReduction(rng: Rng): AlgebraQuestion {
  const id = nextQuestionId(3);
  if (rng() < 0.55) {
    const a = pickNonZero(rng, -6, 6);
    let b = pickNonZero(rng, -8, -2);
    if (a + b === 0) b -= 1;
    const c1 = pickNonZero(rng, -7, 7);
    let c2 = pickNonZero(rng, -8, 6);
    if (c1 + c2 === 0) c2 -= 2;

    const sumX = a + b;
    const sumC = c1 + c2;
    const termA = formatPoly(0, a, 0);
    const termB =
      b < 0
        ? ` ${MINUS} ${Math.abs(b) === 1 ? 'x' : `${Math.abs(b)}x`}`
        : ` + ${b === 1 ? 'x' : `${b}x`}`;
    const prompt = `${termA}${fmtAddConst(c1)}${termB}${fmtAddConst(c2)}`;
    const correct = formatPoly(0, sumX, sumC);
    const { choices, correctIndex } = buildUniqueChoices(
      rng,
      correct,
      [
        formatPoly(0, Math.abs(a) + Math.abs(b), sumC),
        formatPoly(0, sumX, -sumC),
        formatPoly(0, -sumX, sumC),
      ],
      [
        formatPoly(0, a - b, c1 - c2),
        formatPoly(0, sumX + sumC, 0),
        formatPoly(0, sumX, sumC + 2),
      ]
    );
    return {
      id,
      stageId: 3,
      grade: '4ème',
      skill: 'reduction',
      verb: 'Réduire',
      promptExpression: prompt,
      choices,
      correctIndex,
      correctExpression: correct,
      ruleTitle: 'Réduire avec des relatifs',
      ruleFormula: 'ax − bx = (a − b)x',
      explanation: `En x : ${fmtSignedNum(a)} + (${fmtSignedNum(b)}) = ${fmtSignedNum(sumX)}. En nombres : ${fmtSignedNum(c1)} + (${fmtSignedNum(c2)}) = ${fmtSignedNum(sumC)}.`,
      evalPrompt: (x) => a * x + c1 + b * x + c2,
      evalCorrect: (x) => sumX * x + sumC,
    };
  }

  const a2 = randInt(rng, 1, 5);
  let b2 = -randInt(rng, 2, 7);
  if (a2 + b2 === 0) b2 -= 1;
  const a1 = pickNonZero(rng, -5, 5);
  let b1 = pickNonZero(rng, -5, 5);
  if (a1 + b1 === 0) b1 = a1 > 0 ? -a1 - 1 : -a1 + 1;

  const sum2 = a2 + b2;
  const sum1 = a1 + b1;
  const tA2 = a2 === 1 ? 'x²' : `${a2}x²`;
  const tA1 =
    a1 < 0
      ? ` ${MINUS} ${Math.abs(a1) === 1 ? 'x' : `${Math.abs(a1)}x`}`
      : ` + ${a1 === 1 ? 'x' : `${a1}x`}`;
  const tB2 = ` ${MINUS} ${Math.abs(b2)}x²`;
  const tB1 =
    b1 < 0
      ? ` ${MINUS} ${Math.abs(b1) === 1 ? 'x' : `${Math.abs(b1)}x`}`
      : ` + ${b1 === 1 ? 'x' : `${b1}x`}`;
  const prompt = `${tA2}${tA1}${tB2}${tB1}`;
  const correct = formatPoly(sum2, sum1, 0);
  const { choices, correctIndex } = buildUniqueChoices(
    rng,
    correct,
    [formatPoly(-sum2, sum1, 0), formatPoly(sum2, -sum1, 0), formatPoly(sum2 + sum1, 0, 0)],
    [formatPoly(a2 - b2, sum1, 0), formatPoly(sum2, a1 - b1, 0), formatPoly(sum2, sum1 + 1, 0)]
  );
  return {
    id,
    stageId: 3,
    grade: '4ème',
    skill: 'reduction',
    verb: 'Réduire',
    promptExpression: prompt,
    choices,
    correctIndex,
    correctExpression: correct,
    ruleTitle: 'Réduire x² et x avec relatifs',
    ruleFormula: 'ax² − bx² = (a − b)x²',
    explanation: `En x² : ${a2} − ${Math.abs(b2)} = ${fmtSignedNum(sum2)}. En x : ${fmtSignedNum(a1)} + (${fmtSignedNum(b1)}) = ${fmtSignedNum(sum1)}.`,
    evalPrompt: (x) => a2 * x * x + a1 * x + b2 * x * x + b1 * x,
    evalCorrect: (x) => sum2 * x * x + sum1 * x,
  };
}

export function generateQuestionForStage(stageId: number, rng: Rng = Math.random): AlgebraQuestion {
  const clamped = Math.max(0, Math.min(5, stageId));
  switch (clamped) {
    case 0:
      return generateStage0(rng);
    case 1:
      return generateStage1(rng);
    case 2:
      return generateStage2(rng);
    case 3:
      return generateStage3(rng);
    case 4:
      return generateStage4(rng);
    case 5:
    default:
      return generateStage5(rng);
  }
}

export function generateQuestionForSkill(
  skill: SkillCategory,
  grade: FreePracticeGrade = 'mix',
  rng: Rng = Math.random
): AlgebraQuestion {
  const pick4eme = grade === '4eme' || (grade === 'mix' && rng() >= 0.5);

  if (skill === 'simplification') {
    return pick4eme ? generate4emeSimplification(rng) : generateStage0(rng);
  }
  if (skill === 'reduction') {
    return pick4eme ? generate4emeReduction(rng) : generateStage1(rng);
  }
  // developpement
  if (!pick4eme) {
    return generateStage2(rng);
  }
  return rng() < 0.55 ? generateStage4(rng) : generateStage5(rng);
}

