import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, X } from 'lucide-react';
import { LESSON_CHAPTERS } from '../data/lessons';
import { formatPoly } from '../game/algebraEngine';
import type { GradeLevel, LessonChapter } from '../game/types';
import { MathExpr } from './MathExpr';

interface CourseModalProps {
  initialStageId?: number;
  onClose: () => void;
  onPracticeStage: (stageId: number) => void;
}

const MINUS = '−';

function InteractiveRuleLab({ chapter }: { chapter: LessonChapter }) {
  const [k, setK] = useState(chapter.interactiveType === 'distribute_neg' ? -3 : 3);
  const [a, setA] = useState(2);
  const [b, setB] = useState(chapter.grade === '4ème' ? -5 : 4);
  const [c, setC] = useState(chapter.grade === '4ème' ? -4 : 3);
  const [d, setD] = useState(2);

  const fmtSign = (n: number) => (n < 0 ? `${MINUS}${Math.abs(n)}` : String(n));
  const fmtSignedTerm = (n: number) =>
    n < 0 ? ` ${MINUS} ${Math.abs(n)}` : ` + ${n}`;

  if (chapter.interactiveType === 'simplify_pos') {
    const ka = Math.max(1, Math.abs(k));
    const ba = Math.max(1, Math.abs(b));
    return (
      <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#7DD3FC]">
            Atelier interactif · Modifie les nombres
          </span>
          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5">
              <span className="text-[#BAE6FD]">Facteur 1 :</span>
              <button
                type="button"
                aria-label="Diminuer facteur 1"
                onClick={() => setK((v) => Math.max(1, Math.abs(v) - 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-math font-bold w-5 text-center">{ka}</span>
              <button
                type="button"
                aria-label="Augmenter facteur 1"
                onClick={() => setK((v) => Math.min(9, Math.abs(v) + 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                +
              </button>
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#BAE6FD]">Facteur 2 :</span>
              <button
                type="button"
                aria-label="Diminuer facteur 2"
                onClick={() => setB((v) => Math.max(1, Math.abs(v) - 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-math font-bold w-5 text-center">{ba}</span>
              <button
                type="button"
                aria-label="Augmenter facteur 2"
                onClick={() => setB((v) => Math.min(9, Math.abs(v) + 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                +
              </button>
            </label>
          </div>
        </div>
        <div
          data-testid="interactive-lab-output"
          className="font-math text-sm sm:text-base flex flex-wrap items-center gap-2 text-[#FFFBEB]"
        >
          <MathExpr text={`${ka} × x × ${ba}`} />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr className="text-[#BAE6FD]" text={`(${ka} × ${ba}) × x`} />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr className="font-bold text-[#34D399]" text={`${ka * ba}x`} />
        </div>
      </div>
    );
  }

  if (chapter.interactiveType === 'reduce_pos' || chapter.interactiveType === 'reduce_rel') {
    const isRel = chapter.interactiveType === 'reduce_rel';
    const x1 = isRel ? a : Math.max(1, Math.abs(a));
    const x2 = isRel ? c : Math.max(1, Math.abs(c));
    const n1 = isRel ? b : Math.max(1, Math.abs(b));
    const n2 = Math.max(1, Math.abs(d));
    const sumX = x1 + x2;
    const sumN = n1 + n2;

    return (
      <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#7DD3FC]">
            Atelier interactif · Regroupe les familles
          </span>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[#FDE68A]">Terme 2 en x :</span>
              <button
                type="button"
                aria-label="Diminuer coefficient x"
                onClick={() => setC((v) => Math.max(isRel ? -8 : 1, v - 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-math font-bold w-7 text-center">{fmtSign(x2)}</span>
              <button
                type="button"
                aria-label="Augmenter coefficient x"
                onClick={() => setC((v) => Math.min(8, v + 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#BAE6FD]">Constante :</span>
              <button
                type="button"
                aria-label="Diminuer constante"
                onClick={() => setB((v) => Math.max(isRel ? -8 : 1, v - 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-math font-bold w-7 text-center">{fmtSign(n1)}</span>
              <button
                type="button"
                aria-label="Augmenter constante"
                onClick={() => setB((v) => Math.min(8, v + 1))}
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
        <div
          data-testid="interactive-lab-output"
          className="font-math text-sm sm:text-base flex flex-wrap items-center gap-2 text-[#FFFBEB]"
        >
          <MathExpr
            text={`${formatPoly(0, x1, 0)}${fmtSignedTerm(n1)}${
              x2 < 0 ? ` ${MINUS} ${Math.abs(x2)}x` : ` + ${x2}x`
            } + ${n2}`}
          />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr
            className="text-[#BAE6FD]"
            text={`(${fmtSign(x1)}${fmtSignedTerm(x2)})x + (${fmtSign(n1)} + ${n2})`}
          />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr className="font-bold text-[#34D399]" text={formatPoly(0, sumX, sumN)} />
        </div>
      </div>
    );
  }

  if (chapter.interactiveType === 'distribute_pos' || chapter.interactiveType === 'distribute_neg') {
    const isNeg = chapter.interactiveType === 'distribute_neg';
    const factor = isNeg ? (k >= 0 ? -3 : k) : Math.max(2, Math.abs(k));
    const innerA = Math.max(1, Math.abs(a));
    const innerB = b === 0 ? -4 : b;

    return (
      <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold text-[#7DD3FC]">
            Atelier interactif · Teste la distributivité
          </span>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[#FDE68A]">Facteur k :</span>
              <button
                type="button"
                aria-label="Diminuer k"
                onClick={() =>
                  setK((v) => {
                    const next = v - 1;
                    if (isNeg) return Math.max(-7, next === 0 ? -1 : next);
                    return Math.max(2, next);
                  })
                }
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-math font-bold w-7 text-center">{fmtSign(factor)}</span>
              <button
                type="button"
                aria-label="Augmenter k"
                onClick={() =>
                  setK((v) => {
                    const next = v + 1;
                    if (isNeg) return Math.min(-1, next);
                    return Math.min(8, next);
                  })
                }
                className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[#BAE6FD]">Constante b :</span>
              <button
                type="button"
                aria-label="Inverser signe de b"
                onClick={() => setB((v) => (v === 0 ? -4 : -v))}
                className="px-2.5 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-semibold cursor-pointer"
              >
                Changer signe ({innerB > 0 ? '+' : MINUS})
              </button>
            </div>
          </div>
        </div>
        <div
          data-testid="interactive-lab-output"
          className="font-math text-sm sm:text-base flex flex-wrap items-center gap-2 text-[#FFFBEB]"
        >
          <MathExpr text={`${fmtSign(factor)}(${formatPoly(0, innerA, innerB)})`} />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr
            className="text-[#BAE6FD]"
            text={`(${fmtSign(factor)})×${innerA}x + (${fmtSign(factor)})×(${fmtSign(innerB)})`}
          />
          <span className="text-[#7DD3FC]">=</span>
          <MathExpr
            className="font-bold text-[#34D399]"
            text={formatPoly(0, factor * innerA, factor * innerB)}
          />
        </div>
      </div>
    );
  }

  // double_dist: (x + b)(x + d)
  const bVal = b === 0 ? -3 : b;
  const dVal = d === 0 ? 2 : d;
  return (
    <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/30 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-[#7DD3FC]">
          Atelier interactif · Double distributivité (4 produits)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[#FDE68A]">b :</span>
            <button
              type="button"
              aria-label="Diminuer b"
              onClick={() => setB((v) => Math.max(-6, v - 1 === 0 ? -1 : v - 1))}
              className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
            >
              −
            </button>
            <span className="font-math font-bold w-7 text-center">{fmtSign(bVal)}</span>
            <button
              type="button"
              aria-label="Augmenter b"
              onClick={() => setB((v) => Math.min(6, v + 1 === 0 ? 1 : v + 1))}
              className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
            >
              +
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#BAE6FD]">d :</span>
            <button
              type="button"
              aria-label="Diminuer d"
              onClick={() => setD((v) => Math.max(-6, v - 1 === 0 ? -1 : v - 1))}
              className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
            >
              −
            </button>
            <span className="font-math font-bold w-7 text-center">{fmtSign(dVal)}</span>
            <button
              type="button"
              aria-label="Augmenter d"
              onClick={() => setD((v) => Math.min(6, v + 1 === 0 ? 1 : v + 1))}
              className="w-7 h-7 rounded bg-[#0A3E5E] hover:bg-[#10537A] font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>
      <div
        data-testid="interactive-lab-output"
        className="font-math text-sm sm:text-base flex flex-wrap items-center gap-2 text-[#FFFBEB]"
      >
        <MathExpr text={`(${formatPoly(0, 1, bVal)})(${formatPoly(0, 1, dVal)})`} />
        <span className="text-[#7DD3FC]">=</span>
        <MathExpr
          className="text-[#BAE6FD]"
          text={`x² ${dVal < 0 ? `${MINUS} ${Math.abs(dVal)}x` : `+ ${dVal}x`} ${
            bVal < 0 ? `${MINUS} ${Math.abs(bVal)}x` : `+ ${bVal}x`
          } ${bVal * dVal < 0 ? `${MINUS} ${Math.abs(bVal * dVal)}` : `+ ${bVal * dVal}`}`}
        />
        <span className="text-[#7DD3FC]">=</span>
        <MathExpr
          className="font-bold text-[#34D399]"
          text={formatPoly(1, bVal + dVal, bVal * dVal)}
        />
      </div>
    </div>
  );
}

export function CourseModal({ initialStageId = 0, onClose, onPracticeStage }: CourseModalProps) {
  const initialChapter =
    LESSON_CHAPTERS.find((c) => c.stageId === initialStageId) ?? LESSON_CHAPTERS[0];
  const [gradeTab, setGradeTab] = useState<GradeLevel>(initialChapter.grade);
  const [selectedChapterId, setSelectedChapterId] = useState<string>(initialChapter.id);

  const visibleChapters = LESSON_CHAPTERS.filter((c) => c.grade === gradeTab);
  const currentChapter =
    LESSON_CHAPTERS.find((c) => c.id === selectedChapterId) ?? visibleChapters[0];

  const handleGradeSwitch = (nextGrade: GradeLevel) => {
    setGradeTab(nextGrade);
    const firstOfGrade = LESSON_CHAPTERS.find((c) => c.grade === nextGrade);
    if (firstOfGrade) {
      setSelectedChapterId(firstOfGrade.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#021524]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#38BDF8]/40 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#38BDF8]/25 bg-[#052740]">
          <div>
            <h2
              id="course-modal-title"
              className="font-display font-bold text-xl sm:text-2xl text-[#FFFBEB]"
            >
              Carnet de cours · Calcul littéral
            </h2>
            <p className="text-xs sm:text-sm text-[#BAE6FD] mt-0.5">
              Comprendre les règles de 5ème (entiers positifs) et de 4ème (nombres relatifs)
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer le carnet de cours"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-[#E0F2FE] flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grade Level Switcher + Chapter Navigation */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[#38BDF8]/20 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#031626] border border-[#38BDF8]/25" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={gradeTab === '5ème'}
              onClick={() => handleGradeSwitch('5ème')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                gradeTab === '5ème'
                  ? 'bg-[#10B981] text-[#041C2E]'
                  : 'text-[#BAE6FD] hover:text-white'
              }`}
            >
              5ème · Facile (Positifs)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={gradeTab === '4ème'}
              onClick={() => handleGradeSwitch('4ème')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                gradeTab === '4ème'
                  ? 'bg-[#F59E0B] text-[#041C2E]'
                  : 'text-[#BAE6FD] hover:text-white'
              }`}
            >
              4ème · Avancé (Relatifs)
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {visibleChapters.map((ch) => {
              const active = ch.id === currentChapter.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChapterId(ch.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0E4D73] text-white border border-[#38BDF8]'
                      : 'bg-[#06273E] text-[#BAE6FD] border border-transparent hover:border-[#38BDF8]/35'
                  }`}
                >
                  Palier {ch.stageId + 1} · {ch.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Chapter Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          <div>
            <div className="text-xs font-semibold text-[#FDE68A]">
              {currentChapter.grade} · {currentChapter.difficultyLabel}
            </div>
            <h3 className="font-display font-bold text-xl text-[#FFFBEB] mt-0.5">
              {currentChapter.title}
            </h3>
            <p className="text-sm sm:text-base text-[#E0F2FE] leading-relaxed mt-2">
              {currentChapter.summary}
            </p>
          </div>

          {/* Core Rule Formula */}
          <div className="rounded-xl bg-[#072F4A] border border-[#F59E0B]/45 px-4 py-3.5">
            <div className="text-xs font-semibold text-[#FDE68A]">
              {currentChapter.keyRuleTitle}
            </div>
            <div className="font-math font-bold text-base sm:text-lg text-[#FFFBEB] mt-1">
              <MathExpr text={currentChapter.keyRuleFormula} />
            </div>
          </div>

          {/* Interactive Rule Demonstrator */}
          <InteractiveRuleLab key={currentChapter.id} chapter={currentChapter} />

          {/* Worked Examples */}
          <div>
            <h4 className="text-sm font-semibold text-[#BAE6FD] mb-2.5">
              Exemples détaillés pas à pas
            </h4>
            <div className="divide-y divide-[#38BDF8]/15 rounded-xl border border-[#38BDF8]/25 bg-[#052338]">
              {currentChapter.examples.map((ex, i) => (
                <div
                  key={i}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 px-4 py-2.5 text-sm"
                >
                  <span className="font-math font-semibold text-[#FFFBEB]">
                    <MathExpr text={ex.before} />
                  </span>
                  <span className="hidden sm:inline text-[#7DD3FC]" aria-hidden="true">→</span>
                  <span className="text-xs sm:text-sm text-[#BAE6FD]">
                    <MathExpr text={ex.step} />
                  </span>
                  <span className="hidden sm:inline text-[#7DD3FC]" aria-hidden="true">=</span>
                  <span className="font-math font-bold text-[#34D399] sm:text-right">
                    <MathExpr text={ex.after} />
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Classic Pitfall Callout (Dual-coded icon + explicit text, zero thick left border) */}
          <div className="rounded-xl bg-[#2A121C] border border-[#FB7185]/45 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FDA4AF]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Piège classique à éviter</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm font-math">
              <span className="text-[#FDA4AF] line-through">
                Faux : <MathExpr text={currentChapter.pitfallWrong} />
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#6EE7B7] font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Juste : <MathExpr text={currentChapter.pitfallRight} />
                </span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#FFE4E6]/90">
              <MathExpr text={currentChapter.pitfallNote} />
            </p>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#38BDF8]/25 bg-[#052740] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-sm font-semibold text-[#E0F2FE] cursor-pointer transition-colors"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={() => onPracticeStage(currentChapter.stageId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E] font-display font-bold text-sm sm:text-base cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            S’entraîner sur ce palier
          </button>
        </div>
      </div>
    </div>
  );
}
