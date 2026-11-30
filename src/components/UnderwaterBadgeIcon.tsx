import type { BadgeId } from '../game/types';

interface UnderwaterBadgeIconProps {
  id: BadgeId;
  unlocked: boolean;
  accentColor: string;
}

/**
 * Code-authored nautical medallion SVG icons for each underwater precision & speed badge.
 */
export function UnderwaterBadgeIcon({ id, unlocked, accentColor }: UnderwaterBadgeIconProps) {
  const ringStroke = unlocked ? accentColor : '#33536B';
  const fillBg = unlocked ? '#08324E' : '#051E30';
  const primary = unlocked ? accentColor : '#476A82';
  const secondary = unlocked ? '#FFFBEB' : '#648299';

  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0" aria-hidden="true">
      {/* Outer nautical medallion crest */}
      <circle cx="24" cy="24" r="21" fill={fillBg} stroke="#031524" strokeWidth="3" />
      <circle cx="24" cy="24" r="18.5" fill="none" stroke={ringStroke} strokeWidth="2.2" />

      {id === 'oeil_corail' && (
        <g>
          {/* Coral precision compass reticle */}
          <circle cx="24" cy="24" r="9.5" fill="none" stroke={primary} strokeWidth="2.4" />
          <circle cx="24" cy="24" r="3.2" fill={secondary} />
          <path
            d="M24 10 V16 M24 32 V38 M10 24 H16 M32 24 H38"
            stroke={primary}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}

      {id === 'perle_pure' && (
        <g>
          {/* Open tropical oyster shell with glowing pearl */}
          <path
            d="M11 28 C12 18, 36 18, 37 28 C33 34, 15 34, 11 28 Z"
            fill={primary}
            fillOpacity={unlocked ? '0.28' : '0.15'}
            stroke={primary}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M14 27 L18 20 M24 26 V19 M34 27 L30 20"
            stroke={primary}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="26" r="5" fill={secondary} stroke="#041C2E" strokeWidth="1.6" />
          <circle cx="22.4" cy="24.4" r="1.4" fill={primary} />
        </g>
      )}

      {id === 'maitre_lagon' && (
        <g>
          {/* Trident crown crest */}
          <path
            d="M24 36 V13 M16 16 V22 C16 25.5 20 27 24 27 C28 27 32 25.5 32 22 V16"
            fill="none"
            stroke={primary}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 10 L21 15 H27 Z M16 12 L13.5 16.5 H18.5 Z M32 12 L29.5 16.5 H34.5 Z"
            fill={secondary}
          />
        </g>
      )}

      {id === 'nageoire_vive' && (
        <g>
          {/* Swift tropical fin cutting waves */}
          <path
            d="M14 31 C15 20, 23 13, 33 13 C29 19, 28 25, 32 31 Z"
            fill={primary}
            stroke="#041C2E"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M11 34 Q18 30, 24 34 T37 34"
            fill="none"
            stroke={secondary}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {id === 'torpille_sonar' && (
        <g>
          {/* Sonar pulse speed emblem */}
          <ellipse cx="19" cy="24" rx="8" ry="5" fill={primary} stroke="#041C2E" strokeWidth="1.6" />
          <circle cx="22" cy="24" r="2" fill={secondary} />
          <path
            d="M29 18 A8 8 0 0 1 29 30 M33 14.5 A12.5 12.5 0 0 1 33 33.5"
            fill="none"
            stroke={secondary}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {id === 'eclair_manta' && (
        <g>
          {/* Sleek manta ray gliding fast */}
          <path
            d="M36 22 C28 13, 18 14, 12 22 L19 24 L15 33 L24 27 C30 27, 34 25, 36 22 Z"
            fill={primary}
            stroke="#041C2E"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M11 17 H17 M9 27 H14"
            stroke={secondary}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
