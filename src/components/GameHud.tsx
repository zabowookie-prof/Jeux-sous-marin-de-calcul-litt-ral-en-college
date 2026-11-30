import {
  BookOpen,
  CheckCircle2,
  Crown,
  Infinity as InfinityIcon,
  Pause,
  Radio,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Timer,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { computeAccuracyPercent, REEF_STAGES } from '../game/rules';
import type { FeedbackBanner, FreePracticeGrade, HudSnapshot, SkillCategory } from '../game/types';
import { CircularCountdown } from './CircularCountdown';
import { MathExpr } from './MathExpr';

const SKILL_LABELS: Record<SkillCategory, string> = {
  simplification: 'Simplification',
  reduction: 'Réduction',
  developpement: 'Développement',
};

const GRADE_LABELS: Record<FreePracticeGrade, string> = {
  '5eme': '5ème · Positifs',
  '4eme': '4ème · Relatifs',
  mix: '5ème & 4ème',
};

interface GameHudProps {
  hud: HudSnapshot;
  feedback: FeedbackBanner | null;
  muted: boolean;
  sonarEnabled: boolean;
  onFireChoice: (index: number) => void;
  onOpenCourse: () => void;
  onOpenDisplaySettings: () => void;
  onToggleMute: () => void;
  onToggleSonar: () => void;
  onPause: () => void;
  onRestart: () => void;
  onFinishFreePractice: () => void;
  onChangeFreePractice: () => void;
  onSkipFreePractice: () => void;
}

function HullSocketIcon({ state }: { state: 'full' | 'low' | 'empty' }) {
  const fill =
    state === 'full' ? '#10B981' : state === 'low' ? '#F59E0B' : 'rgba(15, 45, 70, 0.75)';
  const highlight =
    state === 'full' ? '#6EE7B7' : state === 'low' ? '#FDE68A' : 'rgba(125, 211, 252, 0.2)';
  const stroke = state === 'empty' ? '#33658A' : '#041C2E';

  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
      {/* Dark outer silhouette */}
      <path
        d="M12 2.5 L20 6.5 V12.5 C20 17.2 16.5 20.6 12 22 C7.5 20.6 4 17.2 4 12.5 V6.5 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Top specular highlight */}
      {state !== 'empty' && (
        <path
          d="M7 8 L12 5.6 L17 8"
          fill="none"
          stroke={highlight}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {/* Cracked indicator on low hull */}
      {state === 'low' && (
        <path
          d="M12 8 L10.5 12 L13.5 13.5 L11.5 18"
          fill="none"
          stroke="#041C2E"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function GameHud({
  hud,
  feedback,
  muted,
  sonarEnabled,
  onFireChoice,
  onOpenCourse,
  onOpenDisplaySettings,
  onToggleMute,
  onToggleSonar,
  onPause,
  onRestart,
  onFinishFreePractice,
  onChangeFreePractice,
  onSkipFreePractice,
}: GameHudProps) {
  const stage = REEF_STAGES[hud.stageIndex] ?? REEF_STAGES[0];
  const isFree = hud.isFreePractice;
  const isTimeAttack = hud.isTimeAttack;
  const activeBoss = hud.activeBoss;
  const freeSkillLabel = hud.freePracticeSkill ? SKILL_LABELS[hud.freePracticeSkill] : '';
  const freeGradeLabel = hud.freePracticeGrade ? GRADE_LABELS[hud.freePracticeGrade] : '';
  const accuracy = computeAccuracyPercent(hud.totalCorrect, hud.totalAnswered);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP PERIMETER HUD */}
      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Free Practice Status OR Circular Time Attack Timer OR Arcade Hull Vitality */}
        {isFree ? (
          <div
            data-testid="free-practice-hud-badge"
            className="order-1 flex flex-col gap-1.5 bg-[#042433]/92 border border-[#34D399]/50 rounded-xl px-3 py-2 min-w-[172px] sm:min-w-[210px]"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#34D399]">
              <InfinityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Entraînement libre</span>
            </div>
            <div className="text-xs text-[#FFFBEB] font-semibold whitespace-nowrap">
              {freeSkillLabel} · <span className="text-[#BAE6FD] font-normal">{freeGradeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#A7F3D0]">Sans vie ni chrono</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeFreePractice();
                }}
                className="pointer-events-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#7DD3FC] hover:text-white cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                Notion
              </button>
            </div>
          </div>
        ) : isTimeAttack ? (
          <div
            data-testid="time-attack-hud-panel"
            className="order-1 flex items-center gap-2.5 sm:gap-3"
          >
            <CircularCountdown
              remainingSec={hud.timeAttackRemainingSec}
              durationSec={hud.timeAttackDurationSec}
            />
            <div className="flex flex-col gap-1 bg-[#041E32]/92 border border-[#38BDF8]/45 rounded-xl px-3 py-2 min-w-[144px] sm:min-w-[172px]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#38BDF8] whitespace-nowrap">
                <Timer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Contre-la-montre</span>
              </div>
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#FFFBEB] whitespace-nowrap">
                <span className="text-[#BAE6FD]">Réussies :</span>
                <span
                  data-testid="time-attack-correct-count"
                  className="font-math font-bold text-sm text-[#34D399] tabular-nums"
                >
                  {hud.totalCorrect}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#7DD3FC] whitespace-nowrap">
                <span className="font-semibold text-[#FDE68A]">{stage.grade}</span>
                <span>Record : {hud.timeAttackBestCorrect}</span>
              </div>
            </div>
          </div>
        ) : activeBoss ? (
          <div
            data-testid="boss-hud-panel"
            className="order-1 flex flex-col gap-1.5 bg-[#1B0C1E]/94 border-2 border-[#F59E0B]/80 rounded-xl px-3.5 py-2.5 min-w-[218px] sm:min-w-[276px] shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#FDE047] whitespace-nowrap">
                <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span>BOSS {activeBoss.grade} · {activeBoss.name}</span>
              </div>
              <div
                className="flex items-center gap-0.5 shrink-0"
                aria-label={`Coque du sous-marin : ${hud.hp} sur ${hud.maxHp}`}
              >
                {Array.from({ length: hud.maxHp }).map((_, i) => {
                  const socketState =
                    i < hud.hp ? (hud.hp === 1 ? 'low' : 'full') : 'empty';
                  return <HullSocketIcon key={i} state={socketState} />;
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-[#FEF3C7]">
              <span className="font-semibold">Série sans erreur requise</span>
              <span
                data-testid="boss-streak-counter"
                className="font-math font-bold text-xs text-[#34D399] tabular-nums"
              >
                {hud.bossStreak}/{hud.bossRequiredStreak}
              </span>
            </div>

            <div
              className="grid grid-cols-10 gap-1"
              aria-label={`Progression contre le Boss : ${hud.bossStreak} sur ${hud.bossRequiredStreak} réponses sans erreur`}
            >
              {Array.from({ length: hud.bossRequiredStreak }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 rounded-sm transition-colors ${
                    i < hud.bossStreak ? 'bg-[#F59E0B]' : 'bg-[#3B1D42]'
                  }`}
                />
              ))}
            </div>

            <div className="text-[11px] text-[#BAE6FD] truncate">
              Récompense : <span className="text-[#FDE68A] font-semibold">{activeBoss.rewardName}</span>
            </div>
          </div>
        ) : (
          <div className="order-1 flex flex-col gap-1.5 bg-[#041E32]/90 border border-[#38BDF8]/35 rounded-xl px-3 py-2 min-w-[144px] sm:min-w-[188px]">
            <div
              className="flex items-center gap-1"
              aria-label={`Coque du sous-marin : ${hud.hp} sur ${hud.maxHp}`}
            >
              {Array.from({ length: hud.maxHp }).map((_, i) => {
                const socketState =
                  i < hud.hp ? (hud.hp === 1 ? 'low' : 'full') : 'empty';
                return <HullSocketIcon key={i} state={socketState} />;
              })}
              <span className="ml-1.5 text-xs font-math font-semibold text-[#BAE6FD]">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#E0F2FE] whitespace-nowrap">
              <span className="font-semibold text-[#FDE68A]">{stage.grade}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[115px] sm:max-w-[140px]">{stage.name}</span>
            </div>

            <div
              className="flex items-center gap-1"
              aria-label={`Progression du palier : ${hud.stageProgress} sur ${hud.stageTarget}`}
            >
              {Array.from({ length: hud.stageTarget }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${
                    i < hud.stageProgress ? 'bg-[#10B981]' : 'bg-[#0F3B57]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Top-Center: Screen-reader mirror of under-submarine calculation + transient feedback banner */}
        <div className="order-3 sm:order-2 flex flex-col items-center w-full sm:w-auto sm:max-w-[460px] sm:flex-1">
          <div className="sr-only" aria-live="polite">
            <span>{hud.question.verb} : </span>
            <span data-testid="mission-expression">{hud.question.promptExpression}</span>
          </div>

          {/* Concise Pedagogical Feedback Micro-Banner */}
          {feedback && (
            <div
              key={feedback.id}
              data-testid="feedback-banner"
              role="status"
              aria-live="polite"
              className={`w-full rounded-xl px-3.5 py-2 text-left border text-xs sm:text-sm shadow-[0_6px_18px_rgba(2,16,28,0.45)] ${
                feedback.kind === 'correct'
                  ? 'bg-[#042F2E]/95 border-[#10B981] text-[#D1FAE5]'
                  : feedback.kind === 'stageup'
                    ? 'bg-[#291D04]/95 border-[#F59E0B] text-[#FEF3C7]'
                    : 'bg-[#3B0D19]/95 border-[#FB7185] text-[#FFE4E6]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <MathExpr text={feedback.title} />
                {feedback.formula && (
                  <span className="font-math text-xs text-[#FFFBEB] opacity-95">
                    <MathExpr text={feedback.formula} />
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug opacity-95">
                <MathExpr text={feedback.detail} />
              </p>
            </div>
          )}
        </div>

        {/* Top-Right: Practice Counter OR Arcade Score + Compact Utility Buttons */}
        <div className="order-2 sm:order-3 flex flex-col items-end gap-1.5">
          {isFree ? (
            <div className="flex items-baseline gap-2.5 bg-[#042433]/92 border border-[#34D399]/40 rounded-xl px-3 py-1.5">
              <div className="text-right">
                <div className="text-[10px] font-semibold tracking-wider text-[#A7F3D0]">RÉUSSIS</div>
                <div
                  data-testid="practice-correct-count"
                  className="font-math font-bold text-xl sm:text-2xl leading-none text-[#FFFBEB] hud-text-stroke"
                >
                  {hud.totalCorrect}
                </div>
              </div>
              <div className="text-right pl-2 border-l border-[#38BDF8]/30">
                <div className="text-[10px] font-semibold text-[#BAE6FD]">PRÉCISION</div>
                <div className="font-math font-bold text-lg leading-none text-[#34D399]">
                  {accuracy}%
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-baseline gap-2.5 bg-[#041E32]/90 border border-[#38BDF8]/35 rounded-xl px-3 py-1.5">
              <div className="text-right">
                <div className="text-[10px] font-semibold tracking-wider text-[#BAE6FD]">SCORE</div>
                <div
                  data-testid="hud-score"
                  className="font-math font-bold text-xl sm:text-2xl leading-none text-[#FFFBEB] hud-text-stroke"
                >
                  {Math.round(hud.score)}
                </div>
              </div>
              {hud.combo >= 2 && (
                <div
                  data-testid="hud-combo"
                  className="text-right pl-2 border-l border-[#38BDF8]/30"
                >
                  <div className="text-[10px] font-semibold text-[#FDE68A]">COMBO</div>
                  <div className="font-math font-bold text-lg leading-none text-[#F59E0B]">
                    ×{hud.combo}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {isFree && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Passer à un autre exercice"
                  title="Nouvel exercice"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSkipFreePractice();
                  }}
                  className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="finish-practice-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFinishFreePractice();
                  }}
                  className="h-9 px-3 rounded-lg bg-[#064E3B]/95 hover:bg-[#047857] border border-[#34D399]/60 text-[#ECFDF5] font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                  Terminer
                </button>
              </>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-display-settings-btn"
              aria-label="Réglages de police et couleurs (A)"
              title="Taille et couleurs des polices (A)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDisplaySettings();
              }}
              className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#FDE68A] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Type className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Ouvrir le cours (C)"
              title="Cours 5ème / 4ème (C)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenCourse();
              }}
              className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-sonar-btn"
              aria-pressed={sonarEnabled}
              aria-label={
                sonarEnabled
                  ? 'Désactiver le bruit de sonar (N)'
                  : 'Activer le bruit de sonar (N)'
              }
              title={sonarEnabled ? 'Bruit de sonar activé (N)' : 'Bruit de sonar coupé (N)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSonar();
              }}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                sonarEnabled
                  ? 'bg-[#06384E]/95 hover:bg-[#0B4D6B] border-[#38BDF8]/65 text-[#38BDF8] hover:text-white'
                  : 'bg-[#041E32]/85 hover:bg-[#0B3B59] border-[#64748B]/45 text-[#64748B] hover:text-[#BAE6FD]'
              }`}
            >
              <Radio className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Activer le son (M)' : 'Couper le son (M)'}
              title="Son (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mettre en pause (P)"
              title="Pause (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Pause className="w-4 h-4" />
            </button>
            {!isFree && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Recommencer la plongée (R)"
                title="Recommencer (R)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-9 h-9 rounded-lg bg-[#041E32]/92 hover:bg-[#0B3B59] border border-[#38BDF8]/40 text-[#BAE6FD] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM COMPACT QUICK-SONAR BAR (Synced 1:1 with the 4 swimming creatures) */}
      <div className="flex justify-center pointer-events-auto">
        <div
          role="group"
          aria-label="Cibles sonar rapides"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-3xl bg-[#041E32]/92 border border-[#38BDF8]/35 rounded-xl p-2"
        >
          {hud.choicesOrder.map((expr, idx) => (
            <button
              key={`${hud.question.id}-${idx}`}
              type="button"
              tabIndex={-1}
              data-testid={`sonar-choice-${idx}`}
              onClick={(e) => {
                e.currentTarget.blur();
                onFireChoice(idx);
              }}
              className="flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg bg-[#08324E] hover:bg-[#0E4A70] active:scale-[0.98] border border-[#38BDF8]/45 hover:border-[#F59E0B] text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
            >
              <span className="w-6 h-6 rounded-md bg-[#F59E0B] text-[#041C2E] font-display font-bold text-xs flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="font-math font-bold math-result-text leading-tight truncate">
                <MathExpr text={expr} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
