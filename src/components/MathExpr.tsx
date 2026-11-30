import { tokenizeMathExpression } from '../utils/mathText';

interface MathExprProps {
  text: string;
  className?: string;
}

/**
 * Renders algebraic text with variable `x` in a distinct cursive font and vivid color
 * so students never confuse `x` with the upright multiplication symbol `×`.
 */
export function MathExpr({ text, className }: MathExprProps) {
  const tokens = tokenizeMathExpression(text);
  return (
    <span className={className}>
      {tokens.map((tok, i) => {
        if (tok.kind === 'var_x') {
          return (
            <span key={i} className="font-cursive-x">
              x
            </span>
          );
        }
        if (tok.kind === 'mul') {
          return (
            <span key={i} className="math-mul">
              ×
            </span>
          );
        }
        return <span key={i}>{tok.text}</span>;
      })}
    </span>
  );
}
