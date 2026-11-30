import { useState } from 'react';
import { CheckCircle2, Crown, Lock, Play, X } from 'lucide-react';
import {
  getBadgeRemainingProgress,
  UNDERWATER_BADGES,
  type BadgeProgressStats,
} from '../game/badges';
import { REEF_BOSSES } from '../game/bosses';
import type { BadgeCategory, BadgeId, BossId } from '../game/types';
import { UnderwaterBadgeIcon } from './UnderwaterBadgeIcon';

interface AchievementsModalProps {
  unlockedIds: BadgeId[];
  unlockedBossRewards: BossId[];
  stats: BadgeProgressStats;
  onClose: () => void;
  onStartPlay: () => void;
}

type CategoryFilter = 'all' | BadgeCategory | 'boss';

function formatBestSpeed(sec: number | null): string {
  if (sec === null) return '—';
  return `${sec.toFixed(1).replace('.', ',')} s`;
}

export function AchievementsModal({
  unlockedIds,
  unlockedBossRewards,
  stats,
  onClose,
  onStartPlay,
}: AchievementsModalProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const filteredBadges =
    filter === 'boss'
      ? []
      : filter === 'all'
        ? UNDERWATER_BADGES
        : UNDERWATER_BADGES.filter((b) => b.category === filter);

  const showBossSection = filter === 'all' || filter === 'boss';
  const unlockedCount = unlockedIds.length + unlockedBossRewards.length;
  const totalCount = UNDERWATER_BADGES.length + REEF_BOSSES.length;
  const collectionPercent = Math.round((unlockedCount / totalCount) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#021524]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#041E32] border border-[#38BDF8]/40 shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#38BDF8]/25 bg-[#052740]">
          <div>
            <h2
              id="achievements-modal-title"
              className="font-display font-bold text-xl sm:text-2xl text-[#FFFBEB]"
            >
              Succès sous-marins
            </h2>
            <p className="text-xs sm:text-sm text-[#BAE6FD] mt-0.5">
              {unlockedCount}/{totalCount} badges débloqués · {stats.runsPlayed}{' '}
              {stats.runsPlayed > 1 ? 'plongées enregistrées' : 'plongée enregistrée'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer les succès"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-[#E0F2FE] flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Bar & Category Filter */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[#38BDF8]/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex p-1 rounded-xl bg-[#031626] border border-[#38BDF8]/25"
              role="tablist"
              aria-label="Filtrer les succès par catégorie"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                onClick={() => setFilter('all')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'all'
                    ? 'bg-[#F59E0B] text-[#041C2E]'
                    : 'text-[#BAE6FD] hover:text-white'
                }`}
              >
                Tous ({totalCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'precision'}
                onClick={() => setFilter('precision')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'precision'
                    ? 'bg-[#10B981] text-[#041C2E]'
                    : 'text-[#BAE6FD] hover:text-white'
                }`}
              >
                Précision (3)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'rapidite'}
                onClick={() => setFilter('rapidite')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'rapidite'
                    ? 'bg-[#38BDF8] text-[#041C2E]'
                    : 'text-[#BAE6FD] hover:text-white'
                }`}
              >
                Rapidité (3)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'boss'}
                onClick={() => setFilter('boss')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === 'boss'
                    ? 'bg-[#F59E0B] text-[#041C2E]'
                    : 'text-[#FDE68A] hover:text-white'
                }`}
              >
                Boss ({REEF_BOSSES.length})
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-math text-[#BAE6FD]">
              <span>Collection : {collectionPercent} %</span>
              <div className="w-28 h-2 rounded-full bg-[#09324D] overflow-hidden">
                <div
                  className="h-full bg-[#F59E0B] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${collectionPercent / 100})` }}
                />
              </div>
            </div>
          </div>

          {/* Personal Records Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#06263C] border border-[#38BDF8]/20 px-3 py-2 text-center">
              <div className="text-[11px] font-semibold text-[#BAE6FD]">MEILLEURE PRÉCISION</div>
              <div className="font-math font-bold text-base sm:text-lg text-[#34D399] mt-0.5">
                {stats.runsPlayed > 0 ? `${stats.bestAccuracyPercent} %` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#06263C] border border-[#38BDF8]/20 px-3 py-2 text-center">
              <div className="text-[11px] font-semibold text-[#BAE6FD]">MEILLEUR RÉFLEXE</div>
              <div className="font-math font-bold text-base sm:text-lg text-[#38BDF8] mt-0.5">
                {formatBestSpeed(stats.overallFastestSec)}
              </div>
            </div>
            <div className="rounded-xl bg-[#06263C] border border-[#38BDF8]/20 px-3 py-2 text-center">
              <div className="text-[11px] font-semibold text-[#BAE6FD]">RECORD JUSTES / PARTIE</div>
              <div className="font-math font-bold text-base sm:text-lg text-[#F59E0B] mt-0.5">
                {stats.runsPlayed > 0 ? stats.bestCorrectInRun : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Badges List with Remaining Progress Descriptions */}
        <div
          className="flex-1 overflow-y-auto px-5 sm:px-6 py-5"
          data-testid="achievements-list"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredBadges.map((badge) => {
              const progress = getBadgeRemainingProgress(badge.id, unlockedIds, stats);
              const pct = Math.round(progress.progressRatio * 100);

              return (
                <article
                  key={badge.id}
                  data-testid={`achievement-card-${badge.id}`}
                  data-unlocked={progress.unlocked ? 'true' : 'false'}
                  className={`rounded-xl p-4 border flex flex-col gap-3 ${
                    progress.unlocked
                      ? 'bg-[#072E47] border-[#10B981]/60'
                      : 'bg-[#041B2D] border-[#38BDF8]/22'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <UnderwaterBadgeIcon
                      id={badge.id}
                      unlocked={progress.unlocked}
                      accentColor={badge.accentColor}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`font-display font-bold text-base truncate ${
                            progress.unlocked ? 'text-[#FFFBEB]' : 'text-[#CBD5E1]'
                          }`}
                        >
                          {badge.name}
                        </h3>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                            progress.unlocked ? 'text-[#34D399]' : 'text-[#94A3B8]'
                          }`}
                        >
                          {progress.unlocked ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {progress.unlocked ? 'Débloqué' : 'À débloquer'}
                        </span>
                      </div>

                      <div className="text-xs text-[#7DD3FC] mt-0.5">
                        {badge.categoryLabel} · Palier {badge.tier}
                      </div>
                      <p className="text-xs text-[#BAE6FD]/90 mt-1">
                        Objectif : {badge.requirement}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar & Remaining Progress Description */}
                  <div className="pt-2 border-t border-[#38BDF8]/15 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#FDE68A]">
                        {progress.unlocked ? 'Statut' : 'Progression restante'}
                      </span>
                      <span className="font-math font-semibold text-[#E0F2FE]">
                        {progress.progressLabel}
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-[#09324D] overflow-hidden">
                      <div
                        className={`h-full transition-transform duration-200 origin-left ${
                          progress.unlocked ? 'bg-[#10B981]' : 'bg-[#38BDF8]'
                        }`}
                        style={{ transform: `scaleX(${Math.max(0, Math.min(1, pct / 100))})` }}
                      />
                    </div>

                    <p
                      data-testid={`achievement-remaining-${badge.id}`}
                      className={`text-xs leading-relaxed ${
                        progress.unlocked ? 'text-[#6EE7B7]' : 'text-[#E0F2FE]/90'
                      }`}
                    >
                      {progress.remainingText}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {showBossSection && (
            <div className={filteredBadges.length > 0 ? 'mt-5' : ''}>
              <h3 className="font-display font-bold text-sm text-[#FDE047] mb-3 inline-flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                Trophées de Boss &amp; Récompenses spéciales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {REEF_BOSSES.map((boss) => {
                  const unlocked = unlockedBossRewards.includes(boss.id);
                  return (
                    <article
                      key={boss.id}
                      data-testid={`achievement-boss-${boss.id}`}
                      data-unlocked={unlocked ? 'true' : 'false'}
                      className={`rounded-xl p-4 border flex flex-col gap-2.5 ${
                        unlocked
                          ? 'bg-[#251E09] border-[#F59E0B]/70'
                          : 'bg-[#041B2D] border-[#38BDF8]/22'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#F59E0B]">
                            Boss {boss.grade} · {boss.name}
                          </div>
                          <h4
                            className={`font-display font-bold text-base mt-0.5 ${
                              unlocked ? 'text-[#FFFBEB]' : 'text-[#CBD5E1]'
                            }`}
                          >
                            {boss.rewardName}
                          </h4>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                            unlocked ? 'text-[#34D399]' : 'text-[#94A3B8]'
                          }`}
                        >
                          {unlocked ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {unlocked ? 'Débloqué' : 'À débloquer'}
                        </span>
                      </div>
                      <p className="text-xs text-[#BAE6FD]/90 leading-relaxed">
                        {boss.rewardDescription}
                      </p>
                      <p className="text-xs text-[#E0F2FE]/85 pt-2 border-t border-[#38BDF8]/15">
                        {unlocked
                          ? 'Récompense active sur ton sous-marin en plongée !'
                          : `Défi : enchaîne ${boss.requiredStreak} questions sans erreur face au ${boss.name} en mode Parcours 5e → 4e.`}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#38BDF8]/25 bg-[#052740] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#083452] hover:bg-[#0E4A70] text-sm font-semibold text-[#E0F2FE] cursor-pointer transition-colors"
          >
            Retour au menu
          </button>
          <button
            type="button"
            onClick={onStartPlay}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#041C2E] font-display font-bold text-sm sm:text-base cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            Plonger pour débloquer
          </button>
        </div>
      </div>
    </div>
  );
}
