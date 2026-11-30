import { Cloud, Infinity as InfinityIcon, Radio, Timer, Type } from 'lucide-react';
import type { BossId, DifficultyMode } from '../game/types';

interface TitleOverlayProps {
  mode: DifficultyMode;
  bestScore: number;
  timeAttackBestCorrect: number;
  unlockedBadgeCount: number;
  totalBadgeCount: number;
  unlockedBossRewards: BossId[];
  sonarEnabled: boolean;
  onModeChange: (mode: DifficultyMode) => void;
  onToggleSonar: () => void;
  onStart: () => void;
  onStartTimeAttack: () => void;
  onOpenFreePractice: () => void;
  onOpenCourse: () => void;
  onOpenAchievements: () => void;
  onOpenDisplaySettings: () => void;
  onOpenDrive: () => void;
}

const MODE_OPTIONS: Array<{
  id: DifficultyMode;
  label: string;
  detail: string;
}> = [
  {
    id: 'progressive',
    label: 'Parcours 5e → 4e',
    detail: '6 paliers progressifs + 2 combats de Boss (10 questions sans erreur)',
  },
  {
    id: '5eme',
    label: '5ème · Facile',
    detail: 'Simplifier, réduire et développer (positifs)',
  },
  {
    id: '4eme',
    label: '4ème · Avancé',
    detail: 'Nombres relatifs, parenthèses et double distributivité',
  },
];

export function TitleOverlay({
  mode,
  bestScore,
  timeAttackBestCorrect,
  unlockedBadgeCount,
  totalBadgeCount,
  unlockedBossRewards,
  sonarEnabled,
  onModeChange,
  onToggleSonar,
  onStart,
  onStartTimeAttack,
  onOpenFreePractice,
  onOpenCourse,
  onOpenAchievements,
  onOpenDisplaySettings,
  onOpenDrive,
}: TitleOverlayProps) {
  const activeOption = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 lg:p-14 pointer-events-none">
      {/* Upper-left negative-space composition: bespoke SVG title emblem & controls */}
      <main className="max-w-xl mt-2 sm:mt-8 pointer-events-auto">
        {/* Custom inline SVG Nautical Reef Title Lockup */}
        <div className="mb-4">
          <svg
            viewBox="0 0 540 124"
            className="w-full max-w-[460px] h-auto overflow-visible"
            role="img"
            aria-label="Récif Littéral"
          >
            {/* Subtle wave-crest underline ornament */}
            <path
              d="M 10 104 Q 70 90, 130 104 T 250 104 T 370 104 T 480 104"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M 10 113 Q 65 103, 120 113 T 230 113 T 340 113"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.9"
            />
            {/* Decorative algebraic coral pearl emblem */}
            <g transform="translate(14, 16)">
              <circle cx="34" cy="34" r="31" fill="#04243A" stroke="#F59E0B" strokeWidth="3.5" />
              <circle cx="34" cy="34" r="24" fill="#0A4D6E" stroke="#38BDF8" strokeWidth="1.5" />
              <text
                x="30"
                y="45"
                textAnchor="middle"
                fill="#FDE047"
                fontFamily="Dancing Script, Brush Script MT, cursive"
                fontWeight="700"
                fontSize="36"
              >
                x
              </text>
              <text
                x="45"
                y="31"
                textAnchor="middle"
                fill="#FFFBEB"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fontSize="16"
              >
                2
              </text>
            </g>

            {/* Primary Title Text with dark outer outline for crisp ocean legibility */}
            <text
              x="98"
              y="55"
              fill="#FFFBEB"
              stroke="#041C2E"
              strokeWidth="7"
              paintOrder="stroke fill"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="46"
              letterSpacing="-0.5"
            >
              Récif Littéral
            </text>
            <text
              x="100"
              y="84"
              fill="#BAE6FD"
              stroke="#041C2E"
              strokeWidth="4"
              paintOrder="stroke fill"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="16"
              letterSpacing="0.4"
            >
              Arcade sous-marine · 5ème Facile &amp; 4ème Avancé
            </text>
          </svg>
        </div>

        <p className="text-sm sm:text-base text-[#E0F2FE] leading-relaxed max-w-md mb-6 [text-shadow:0_1px_4px_rgba(4,24,42,0.9)]">
          Pilote ton sous-marin dans le lagon tropical et vise la créature portant l’expression
          équivalente : simplification, réduction, puis développement avec relatifs.
        </p>

        {/* Clean segmented mode selector */}
        <div className="mb-5">
          <div
            role="radiogroup"
            aria-label="Choisir le niveau de plongée"
            className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#041E32]/90 border border-[#38BDF8]/35"
          >
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onModeChange(opt.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] ${
                    active
                      ? 'bg-[#F59E0B] text-[#041C2E]'
                      : 'text-[#BAE6FD] hover:text-white hover:bg-[#0B3C59]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#BAE6FD] font-medium [text-shadow:0_1px_3px_rgba(4,24,42,0.9)]">
            {activeOption.detail}
            {bestScore > 0 ? ` · Record : ${bestScore} pts` : ''}
            {timeAttackBestCorrect > 0
              ? ` · Chrono 60s : ${timeAttackBestCorrect} rép.`
              : ''}
          </p>
        </div>

        {/* Primary Play Modes & Secondary Menus in clean two-row hierarchy */}
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="px-7 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] active:scale-[0.98] text-[#041C2E] font-display font-bold text-base sm:text-lg shadow-[0_6px_0_#92400E] transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Plonger dans le récif
            </button>

            <button
              type="button"
              data-testid="start-time-attack-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartTimeAttack();
              }}
              className="px-5 py-3.5 rounded-xl bg-[#073654]/95 hover:bg-[#0B4D75] active:scale-[0.98] text-[#E0F2FE] border-2 border-[#38BDF8] shadow-[0_6px_0_#032033] font-display font-bold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <Timer className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              Contre-la-montre · 60 s
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="open-free-practice-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFreePractice();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#05363E]/95 hover:bg-[#084C54] text-[#A7F3D0] border border-[#34D399]/70 font-semibold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34D399]"
            >
              <InfinityIcon className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
              Entraînement libre
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenCourse();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#04243A]/92 hover:bg-[#0A3A58] text-[#FFFBEB] border border-[#38BDF8]/50 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              Cours 5e / 4e
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenAchievements();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#04243A]/92 hover:bg-[#0A3A58] text-[#FDE68A] border border-[#F59E0B]/50 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
            >
              Succès ({unlockedBadgeCount + unlockedBossRewards.length}/{totalBadgeCount + 2})
            </button>

            <button
              type="button"
              data-testid="title-display-settings-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDisplaySettings();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#04243A]/92 hover:bg-[#0A3A58] text-[#BAE6FD] border border-[#38BDF8]/45 font-semibold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <Type className="w-4 h-4 text-[#FDE68A]" aria-hidden="true" />
              Affichage
            </button>

            <button
              type="button"
              data-testid="title-drive-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDrive();
              }}
              className="px-4 py-2.5 rounded-xl bg-[#04243A]/92 hover:bg-[#0A3A58] text-[#E0F2FE] border border-[#38BDF8]/55 font-semibold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <Cloud className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              Google Drive
            </button>
          </div>
        </div>
      </main>

      {/* Bottom control hint + toggleable submarine sonar button */}
      <div className="pointer-events-none flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#BAE6FD]/95 [text-shadow:0_1px_4px_rgba(4,24,42,0.95)]">
        <p className="font-medium">
          Flèches ou ZQSD Piloter · Clic / Espace Tirer le sonar · 1-4 Ciblage rapide · N Sonar · P Pause
        </p>
        <button
          type="button"
          data-testid="title-sonar-btn"
          aria-pressed={sonarEnabled}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleSonar();
          }}
          className={`pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            sonarEnabled
              ? 'bg-[#04243A]/92 hover:bg-[#0A3A58] border-[#38BDF8]/55 text-[#38BDF8]'
              : 'bg-[#041E32]/88 hover:bg-[#0A314C] border-[#64748B]/45 text-[#94A3B8]'
          }`}
        >
          <Radio className="w-3.5 h-3.5" aria-hidden="true" />
          Sonar : {sonarEnabled ? 'Activé' : 'Coupé'}
        </button>
      </div>
    </div>
  );
}
