import { Infinity as InfinityIcon, Play, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import type { FreePracticeConfig, FreePracticeGrade, SkillCategory } from '../game/types';
import { MathExpr } from './MathExpr';

interface FreePracticeModalProps {
  initialConfig: FreePracticeConfig;
  onStart: (config: FreePracticeConfig) => void;
  onClose: () => void;
}

const SKILL_OPTIONS: Array<{
  id: SkillCategory;
  title: string;
  subtitle: string;
  example5e: string;
  example4e: string;
  accent: string;
}> = [
  {
    id: 'simplification',
    title: 'Simplification',
    subtitle: 'Supprimer ×, regrouper facteurs et puissances',
    example5e: '4 × x × x = 4x²',
    example4e: '(−3) × (−2x) = 6x',
    accent: '#38BDF8',
  },
  {
    id: 'reduction',
    title: 'Réduction',
    subtitle: 'Regrouper les termes de la même famille (x², x, nombres)',
    example5e: '5x + 3 + 2x = 7x + 3',
    example4e: '3x − 7x + 4 = −4x + 4',
    accent: '#34D399',
  },
  {
    id: 'developpement',
    title: 'Développement',
    subtitle: 'Distributivité simple, parenthèses et double distributivité',
    example5e: '3(2x + 4) = 6x + 12',
    example4e: '−2(3x − 5) = −6x + 10',
    accent: '#F59E0B',
  },
];

const GRADE_OPTIONS: Array<{
  id: FreePracticeGrade;
  label: string;
  detail: string;
}> = [
  { id: '5eme', label: '5ème · Positifs', detail: 'Entiers positifs uniquement' },
  { id: '4eme', label: '4ème · Relatifs', detail: 'Nombres négatifs et règles des signes' },
  { id: 'mix', label: '5ème & 4ème', detail: 'Mélange progressif des deux niveaux' },
];

export function FreePracticeModal({ initialConfig, onStart, onClose }: FreePracticeModalProps) {
  const [skill, setSkill] = useState<SkillCategory>(initialConfig.skill);
  const [grade, setGrade] = useState<FreePracticeGrade>(initialConfig.grade);

  const activeGrade = GRADE_OPTIONS.find((g) => g.id === grade) ?? GRADE_OPTIONS[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#021524]/84"
      role="dialog"
      aria-modal="true"
      aria-labelledby="free-practice-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#34D399]/50 shadow-[0_24px_64px_rgba(0,0,0,0.68)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#38BDF8]/20 bg-[#052740]">
          <div>
            <div className="flex items-center gap-2">
              <InfinityIcon className="w-5 h-5 text-[#34D399]" aria-hidden="true" />
              <h2
                id="free-practice-title"
                className="font-display font-bold text-xl sm:text-2xl text-[#FFFBEB]"
              >
                Entraînement libre
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#BAE6FD] mt-1">
              Concentre-toi sur une notion précise, sans contrainte de vie ni de temps.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre d'entraînement libre"
            className="w-9 h-9 rounded-lg bg-[#083452] hover:bg-[#0D4A73] border border-[#38BDF8]/35 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Step 1: Skill category selector */}
          <section aria-labelledby="practice-skill-heading">
            <h3
              id="practice-skill-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[#7DD3FC] mb-2.5"
            >
              1. Choisis le type d’exercice
            </h3>

            <div
              role="radiogroup"
              aria-label="Type d'exercice d'entraînement"
              className="grid grid-cols-1 gap-2.5"
            >
              {SKILL_OPTIONS.map((opt) => {
                const selected = skill === opt.id;
                const sample = grade === '4eme' ? opt.example4e : opt.example5e;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`practice-skill-${opt.id}`}
                    onClick={() => setSkill(opt.id)}
                    className={`w-full text-left rounded-xl p-3.5 sm:p-4 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34D399] ${
                      selected
                        ? 'bg-[#083552] border-[#34D399] shadow-[0_0_0_1px_rgba(52,211,153,0.45)]'
                        : 'bg-[#062439] border-[#38BDF8]/25 hover:border-[#38BDF8]/60 hover:bg-[#082E47]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: opt.accent }}
                          aria-hidden="true"
                        />
                        <span className="font-display font-bold text-base sm:text-lg text-[#FFFBEB]">
                          {opt.title}
                        </span>
                      </div>
                      <span className="font-math text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-lg bg-[#041B2D] border border-[#38BDF8]/30 text-[#FFFBEB]">
                        <MathExpr text={sample} />
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#BAE6FD] leading-snug">
                      {opt.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Grade level selector */}
          <section aria-labelledby="practice-grade-heading">
            <h3
              id="practice-grade-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[#7DD3FC] mb-2.5"
            >
              2. Choisis le niveau
            </h3>

            <div
              role="radiogroup"
              aria-label="Niveau des expressions"
              className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            >
              {GRADE_OPTIONS.map((opt) => {
                const selected = grade === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`practice-grade-${opt.id}`}
                    onClick={() => setGrade(opt.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34D399] ${
                      selected
                        ? 'bg-[#0A3E4C] border-[#34D399] text-[#FFFBEB]'
                        : 'bg-[#062439] border-[#38BDF8]/25 text-[#BAE6FD] hover:bg-[#082E47] hover:text-white'
                    }`}
                  >
                    <div className="font-semibold text-sm">{opt.label}</div>
                    <div className="text-[11px] opacity-85 mt-0.5">{opt.detail}</div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#7DD3FC]">
              Niveau actif : <span className="text-[#FFFBEB] font-medium">{activeGrade.detail}</span>
            </p>
          </section>

          {/* Zen mode reassurance box */}
          <div className="rounded-xl bg-[#052E32] border border-[#34D399]/35 px-4 py-3 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[#34D399] mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-[#D1FAE5] leading-relaxed">
              <span className="font-semibold text-[#FFFBEB]">Mode sans pression :</span> vies
              infinies, aucun chronomètre, aucun danger dans le récif et une aide immédiate en cas
              d’erreur.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#38BDF8]/20 bg-[#052740] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] text-[#BAE6FD] font-semibold text-sm cursor-pointer transition-colors"
          >
            Retour au menu
          </button>
          <button
            type="button"
            data-testid="start-free-practice-btn"
            onClick={() => onStart({ skill, grade })}
            className="px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#041C2E] font-display font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            Lancer l’entraînement
          </button>
        </div>
      </div>
    </div>
  );
}
