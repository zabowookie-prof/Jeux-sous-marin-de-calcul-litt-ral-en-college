import {
  BookOpen,
  CheckCircle2,
  Cloud,
  Crown,
  Home,
  Infinity as InfinityIcon,
  Lock,
  Play,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Trophy,
  Type,
} from 'lucide-react';
import { UNDERWATER_BADGES } from '../game/badges';
import { REEF_BOSSES } from '../game/bosses';
import type { FreePracticeGrade, GameState, RunSnapshot, SkillCategory } from '../game/types';
import { MathExpr } from './MathExpr';
import { UnderwaterBadgeIcon } from './UnderwaterBadgeIcon';

const SKILL_NAMES: Record<SkillCategory, string> = {
  simplification: 'Simplification',
  reduction: 'Réduction',
  developpement: 'Développement',
};

const GRADE_NAMES: Record<FreePracticeGrade, string> = {
  '5eme': '5ème · Entiers positifs',
  '4eme': '4ème · Nombres relatifs',
  mix: '5ème & 4ème',
};

interface StatusModalProps {
  gameState: GameState;
  runSnapshot: RunSnapshot | null;
  isFreePractice: boolean;
  sonarEnabled: boolean;
  onToggleSonar: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenCourse: () => void;
  onOpenDisplaySettings: () => void;
  onOpenDrive: () => void;
  onChangeFreePractice: () => void;
  onFinishFreePractice: () => void;
}

function formatFrenchSec(sec: number | null): string {
  if (sec === null) return '—';
  return `${sec.toFixed(1).replace('.', ',')} s`;
}

export function StatusModal({
  gameState,
  runSnapshot,
  isFreePractice,
  sonarEnabled,
  onToggleSonar,
  onResume,
  onRestart,
  onReturnTitle,
  onOpenCourse,
  onOpenDisplaySettings,
  onOpenDrive,
  onChangeFreePractice,
  onFinishFreePractice,
}: StatusModalProps) {
  if (gameState === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#021524]/78"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
      >
        <div className="w-full max-w-md rounded-2xl bg-[#041E32] border border-[#38BDF8]/45 p-6 shadow-[0_24px_56px_rgba(0,0,0,0.6)]">
          <h2
            id="pause-modal-title"
            className="font-display font-bold text-2xl text-[#FFFBEB] text-center"
          >
            Plongée en pause
          </h2>
          <p className="text-sm text-[#BAE6FD] text-center mt-1">
            Prends le temps de relire une règle ou reprends la navigation.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Reprendre
            </button>
            <button
              type="button"
              onClick={onOpenCourse}
              className="w-full py-3 rounded-xl bg-[#083452] hover:bg-[#0D4A73] border border-[#38BDF8]/40 text-[#FFFBEB] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Consulter le cours 5e / 4e
            </button>
            <button
              type="button"
              onClick={onOpenDisplaySettings}
              className="w-full py-3 rounded-xl bg-[#083452] hover:bg-[#0D4A73] border border-[#F59E0B]/40 text-[#FDE68A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Type className="w-4 h-4" />
              Police et couleurs (calculs &amp; résultats)
            </button>
            <button
              type="button"
              aria-pressed={sonarEnabled}
              onClick={onToggleSonar}
              className={`w-full py-3 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                sonarEnabled
                  ? 'bg-[#06384E] hover:bg-[#0B4D6B] border-[#38BDF8]/50 text-[#7DD3FC]'
                  : 'bg-[#062336] hover:bg-[#0A324B] border-[#64748B]/40 text-[#94A3B8]'
              }`}
            >
              <Radio className="w-4 h-4" />
              Bruit de sonar : {sonarEnabled ? 'Activé' : 'Désactivé'}
            </button>
            {isFreePractice ? (
              <>
                <button
                  type="button"
                  onClick={onChangeFreePractice}
                  className="w-full py-3 rounded-xl bg-[#05363E] hover:bg-[#084C54] border border-[#34D399]/45 text-[#A7F3D0] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Changer de notion
                </button>
                <button
                  type="button"
                  onClick={onFinishFreePractice}
                  className="w-full py-3 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] text-[#E0F2FE] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                  Terminer la séance
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-3 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] text-[#E0F2FE] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Recommencer
              </button>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 rounded-xl text-[#BAE6FD] hover:text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              Menu principal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'gameover' && runSnapshot) {
    if (runSnapshot.isFreePractice || runSnapshot.outcome === 'practice_complete') {
      const skillName = runSnapshot.freePracticeSkill
        ? SKILL_NAMES[runSnapshot.freePracticeSkill]
        : 'Calcul littéral';
      const gradeName = runSnapshot.freePracticeGrade
        ? GRADE_NAMES[runSnapshot.freePracticeGrade]
        : '5ème & 4ème';

      return (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#021524]/82"
          role="dialog"
          aria-modal="true"
          aria-labelledby="practice-summary-title"
        >
          <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#34D399]/50 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
            <div className="p-5 sm:p-6 pb-4 text-center border-b border-[#38BDF8]/20 bg-[#052740]">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#10B981]/20 text-[#34D399] mb-2">
                <InfinityIcon className="w-6 h-6" />
              </div>
              <h2
                id="practice-summary-title"
                className="font-display font-bold text-2xl sm:text-3xl text-[#FFFBEB]"
              >
                Séance d’entraînement terminée !
              </h2>
              <p className="text-sm text-[#BAE6FD] mt-1">
                Notion travaillée : <span className="text-[#34D399] font-semibold">{skillName}</span> · {gradeName}
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">RÉUSSIS</div>
                  <div className="font-math font-bold text-xl text-[#FFFBEB] mt-0.5">
                    {runSnapshot.totalCorrect}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">
                    sur {runSnapshot.totalAnswered} essai{runSnapshot.totalAnswered > 1 ? 's' : ''}
                  </div>
                </div>

                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">PRÉCISION</div>
                  <div className="font-math font-bold text-xl text-[#34D399] mt-0.5">
                    {runSnapshot.accuracyPercent}%
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">Mode sans pression</div>
                </div>

                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">MEILLEURE SÉRIE</div>
                  <div className="font-math font-bold text-xl text-[#F59E0B] mt-0.5">
                    {runSnapshot.maxCombo}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">de suite</div>
                </div>
              </div>

              {runSnapshot.missedItems.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-[#FDE68A] mb-2">
                    Expressions à revoir ({runSnapshot.missedItems.length})
                  </h3>
                  <div className="space-y-2">
                    {runSnapshot.missedItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#06253A] border border-[#38BDF8]/20 px-3.5 py-2.5 text-xs sm:text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 font-math">
                          <span className="text-[#FFFBEB] font-semibold">
                            {item.verb} : <MathExpr text={item.promptExpression} />
                          </span>
                          <span className="text-[#34D399] font-bold">
                            = <MathExpr text={item.correctExpression} />
                          </span>
                        </div>
                        <p className="text-xs text-[#BAE6FD] mt-1">
                          <MathExpr text={item.explanation} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={onRestart}
                  className="flex-1 min-w-[160px] py-3 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#041C2E] font-display font-bold text-base cursor-pointer transition-colors"
                >
                  Continuer cette notion
                </button>
                <button
                  type="button"
                  onClick={onChangeFreePractice}
                  className="px-4 py-3 rounded-xl bg-[#083452] hover:bg-[#0E4A70] border border-[#34D399]/45 text-[#A7F3D0] font-semibold text-sm cursor-pointer transition-colors"
                >
                  Changer de notion
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="px-4 py-3 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] text-[#BAE6FD] font-semibold text-sm cursor-pointer transition-colors"
                >
                  Accueil
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const isVictory = runSnapshot.outcome === 'victory';
    const isTimeAttack = runSnapshot.isTimeAttack || runSnapshot.outcome === 'time_up';
    const timeAttackDuration = runSnapshot.timeAttackDurationSec ?? 60;
    const timeAttackBest = runSnapshot.timeAttackBestCorrect ?? runSnapshot.totalCorrect;
    const unlockedSet = new Set(runSnapshot.allUnlockedBadgeIds);
    const newlyUnlockedSet = new Set(runSnapshot.newlyUnlockedBadgeIds);
    const earnedThisRunSet = new Set(runSnapshot.earnedThisRunBadgeIds);

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#021524]/82"
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-modal-title"
      >
        <div
          data-testid={isTimeAttack ? 'time-attack-summary-modal' : 'arcade-summary-modal'}
          className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#041E32] border shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden ${
            isTimeAttack ? 'border-[#38BDF8]/60' : 'border-[#38BDF8]/45'
          }`}
        >
          <div className="p-5 sm:p-6 pb-4 text-center border-b border-[#38BDF8]/20 bg-[#052740]">
            {isTimeAttack ? (
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#38BDF8]/20 text-[#38BDF8] mb-2">
                <Timer className="w-6 h-6" />
              </div>
            ) : (
              isVictory && (
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#F59E0B]/20 text-[#F59E0B] mb-2">
                  <Trophy className="w-6 h-6" />
                </div>
              )
            )}
            <h2
              id="end-modal-title"
              className="font-display font-bold text-2xl sm:text-3xl text-[#FFFBEB]"
            >
              {isTimeAttack
                ? 'Temps écoulé !'
                : isVictory
                  ? 'Récif maîtrisé !'
                  : 'Coque endommagée'}
            </h2>
            <p className="text-sm text-[#BAE6FD] mt-1">
              {isTimeAttack
                ? `Défi Contre-la-montre (${timeAttackDuration} s) · ${runSnapshot.totalCorrect} bonne${runSnapshot.totalCorrect > 1 ? 's' : ''} réponse${runSnapshot.totalCorrect > 1 ? 's' : ''} validée${runSnapshot.totalCorrect > 1 ? 's' : ''}`
                : isVictory
                  ? `Bravo ! Tu as traversé tous les paliers jusqu’à ${runSnapshot.stageReachedName} (${runSnapshot.stageReachedGrade}).`
                  : `Palier atteint : ${runSnapshot.stageReachedName} (${runSnapshot.stageReachedGrade})`}
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            {/* 4 Tabular Stat Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {isTimeAttack ? (
                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/35 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">
                    RÉUSSIES ({timeAttackDuration} S)
                  </div>
                  <div
                    data-testid="time-attack-final-correct"
                    className="font-math font-bold text-xl text-[#38BDF8] mt-0.5 tabular-nums"
                  >
                    {runSnapshot.totalCorrect}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">Record : {timeAttackBest}</div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">SCORE</div>
                  <div className="font-math font-bold text-xl text-[#FFFBEB] mt-0.5 tabular-nums">
                    {runSnapshot.score}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">Record : {runSnapshot.bestScore}</div>
                </div>
              )}

              <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                <div className="text-[11px] font-semibold text-[#BAE6FD]">PRÉCISION</div>
                <div className="font-math font-bold text-xl text-[#34D399] mt-0.5 tabular-nums">
                  {runSnapshot.accuracyPercent}%
                </div>
                <div className="text-[11px] text-[#7DD3FC]">
                  {runSnapshot.totalCorrect}/{runSnapshot.totalAnswered} justes
                </div>
              </div>

              <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                <div className="text-[11px] font-semibold text-[#BAE6FD]">RAPIDITÉ MOY.</div>
                <div className="font-math font-bold text-xl text-[#38BDF8] mt-0.5 tabular-nums">
                  {formatFrenchSec(runSnapshot.averageResponseSec)}
                </div>
                <div className="text-[11px] text-[#7DD3FC]">
                  Record : {formatFrenchSec(runSnapshot.fastestResponseSec)}
                </div>
              </div>

              {isTimeAttack ? (
                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">SCORE</div>
                  <div className="font-math font-bold text-xl text-[#F59E0B] mt-0.5 tabular-nums">
                    {runSnapshot.score}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">
                    Combo max ×{Math.max(1, runSnapshot.maxCombo)}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#062940] border border-[#38BDF8]/25 p-3 text-center">
                  <div className="text-[11px] font-semibold text-[#BAE6FD]">COMBO MAX</div>
                  <div className="font-math font-bold text-xl text-[#F59E0B] mt-0.5 tabular-nums">
                    ×{Math.max(1, runSnapshot.maxCombo)}
                  </div>
                  <div className="text-[11px] text-[#7DD3FC]">{runSnapshot.elapsedSec} s</div>
                </div>
              )}
            </div>

            {/* Underwater Badges Collection (Precision & Speed) */}
            <section aria-labelledby="badges-heading" data-testid="endgame-badges">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                <h3
                  id="badges-heading"
                  className="text-sm font-semibold text-[#FDE68A]"
                >
                  Badges sous-marins · {runSnapshot.allUnlockedBadgeIds.length}/{UNDERWATER_BADGES.length} débloqués
                </h3>
                {runSnapshot.newlyUnlockedBadgeIds.length > 0 && (
                  <span className="text-xs font-semibold text-[#34D399]">
                    +{runSnapshot.newlyUnlockedBadgeIds.length}{' '}
                    {runSnapshot.newlyUnlockedBadgeIds.length > 1
                      ? 'nouveaux badges débloqués !'
                      : 'nouveau badge débloqué !'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {UNDERWATER_BADGES.map((badge) => {
                  const isUnlocked = unlockedSet.has(badge.id);
                  const isNew = newlyUnlockedSet.has(badge.id);
                  const earnedNow = earnedThisRunSet.has(badge.id);

                  return (
                    <div
                      key={badge.id}
                      data-testid={`badge-card-${badge.id}`}
                      data-unlocked={isUnlocked ? 'true' : 'false'}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 border transition-colors ${
                        isNew
                          ? 'bg-[#1D2B1D] border-[#F59E0B]'
                          : isUnlocked
                            ? 'bg-[#072C44] border-[#10B981]/55'
                            : 'bg-[#041B2D] border-[#38BDF8]/18 opacity-80'
                      }`}
                    >
                      <UnderwaterBadgeIcon
                        id={badge.id}
                        unlocked={isUnlocked}
                        accentColor={badge.accentColor}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-display font-bold text-sm truncate ${
                              isUnlocked ? 'text-[#FFFBEB]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {badge.name}
                          </span>
                          <span
                            className={`text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                              isNew
                                ? 'text-[#FBBF24]'
                                : isUnlocked
                                  ? 'text-[#34D399]'
                                  : 'text-[#64748B]'
                            }`}
                          >
                            {!isUnlocked && <Lock className="w-3 h-3" aria-hidden="true" />}
                            {isNew
                              ? 'Nouveau !'
                              : earnedNow
                                ? 'Validé'
                                : isUnlocked
                                  ? 'Débloqué'
                                  : 'Verrouillé'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7DD3FC] mt-0.5">
                          {badge.categoryLabel} · Palier {badge.tier}
                        </div>
                        <p className="text-[11px] text-[#BAE6FD]/85 leading-snug mt-0.5">
                          {badge.requirement}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Boss Trophies & Special Rewards */}
            {(runSnapshot.defeatedBossIdsThisRun.length > 0 ||
              runSnapshot.allUnlockedBossRewardIds.length > 0) && (
              <section aria-labelledby="boss-rewards-heading" data-testid="endgame-boss-rewards">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                  <h3
                    id="boss-rewards-heading"
                    className="text-sm font-semibold text-[#FDE047] inline-flex items-center gap-1.5"
                  >
                    <Crown className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    Récompenses de Boss · {runSnapshot.allUnlockedBossRewardIds.length}/{REEF_BOSSES.length}
                  </h3>
                  {runSnapshot.newlyUnlockedBossRewardIds.length > 0 && (
                    <span className="text-xs font-semibold text-[#34D399]">
                      Nouvelle récompense spéciale débloquée !
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REEF_BOSSES.map((boss) => {
                    const unlocked = runSnapshot.allUnlockedBossRewardIds.includes(boss.id);
                    const isNew = runSnapshot.newlyUnlockedBossRewardIds.includes(boss.id);
                    return (
                      <div
                        key={boss.id}
                        data-testid={`boss-reward-card-${boss.id}`}
                        data-unlocked={unlocked ? 'true' : 'false'}
                        className={`rounded-xl px-3.5 py-2.5 border ${
                          isNew
                            ? 'bg-[#291D04] border-[#F59E0B]'
                            : unlocked
                              ? 'bg-[#072E47] border-[#34D399]/60'
                              : 'bg-[#041B2D] border-[#38BDF8]/18 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-display font-bold text-sm ${
                              unlocked ? 'text-[#FFFBEB]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {boss.rewardName}
                          </span>
                          <span
                            className={`text-[11px] font-semibold whitespace-nowrap ${
                              isNew
                                ? 'text-[#FBBF24]'
                                : unlocked
                                  ? 'text-[#34D399]'
                                  : 'text-[#64748B]'
                            }`}
                          >
                            {isNew ? 'Nouveau !' : unlocked ? 'Débloqué' : 'Verrouillé'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7DD3FC] mt-0.5">
                          Boss {boss.grade} · {boss.name}
                        </div>
                        <p className="text-[11px] text-[#BAE6FD]/85 leading-snug mt-0.5">
                          {boss.rewardDescription}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Pedagogical Review of Missed Expressions */}
            {runSnapshot.missedItems.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#FDE68A] mb-2">
                  Expressions à revoir ({runSnapshot.missedItems.length})
                </h3>
                <div className="space-y-2">
                  {runSnapshot.missedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#06253A] border border-[#38BDF8]/20 px-3.5 py-2.5 text-xs sm:text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-math">
                        <span className="text-[#FFFBEB] font-semibold">
                          {item.verb} : <MathExpr text={item.promptExpression} />
                        </span>
                        <span className="text-[#34D399] font-bold">
                          = <MathExpr text={item.correctExpression} />
                        </span>
                      </div>
                      <p className="text-xs text-[#BAE6FD] mt-1">
                        <MathExpr text={item.explanation} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="flex-1 min-w-[160px] py-3 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E] font-display font-bold text-base cursor-pointer transition-colors"
              >
                {isTimeAttack
                  ? `Rejouer (${timeAttackDuration} s)`
                  : isVictory
                    ? 'Rejouer'
                    : 'Réessayer'}
              </button>
              <button
                type="button"
                onClick={onOpenDrive}
                className="px-4 py-3 rounded-xl bg-[#073754] hover:bg-[#0B4D75] border border-[#38BDF8]/55 text-[#E0F2FE] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Cloud className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                Google Drive
              </button>
              <button
                type="button"
                onClick={onOpenCourse}
                className="px-4 py-3 rounded-xl bg-[#083452] hover:bg-[#0E4A70] border border-[#38BDF8]/40 text-[#FFFBEB] font-semibold text-sm cursor-pointer transition-colors"
              >
                Revoir le cours
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="px-4 py-3 rounded-xl bg-[#062840] hover:bg-[#0A3A5B] text-[#BAE6FD] font-semibold text-sm cursor-pointer transition-colors"
              >
                Accueil
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
