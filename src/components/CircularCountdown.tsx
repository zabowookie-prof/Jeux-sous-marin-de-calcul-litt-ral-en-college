import React from 'react';

interface CircularCountdownProps {
  remainingSec: number;
  durationSec: number;
}

export const CircularCountdown: React.FC<CircularCountdownProps> = ({
  remainingSec,
  durationSec,
}) => {
  const safeDuration = Math.max(1, durationSec);
  const clampedRemaining = Math.max(0, Math.min(safeDuration, remainingSec));
  const progress = clampedRemaining / safeDuration;
  const displaySeconds = Math.ceil(clampedRemaining);

  const radius = 29;
  const strokeWidth = 5.5;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const isUrgent = clampedRemaining <= 10;
  const isWarning = !isUrgent && clampedRemaining <= 20;

  const strokeColor = isUrgent ? '#FB7185' : isWarning ? '#F59E0B' : '#38BDF8';
  const textColor = isUrgent ? 'text-[#FDA4AF]' : isWarning ? 'text-[#FCD34D]' : 'text-[#F0FAFF]';
  const outerBorder = isUrgent
    ? 'border-[#FB7185] shadow-[0_0_18px_rgba(251,113,133,0.42)]'
    : isWarning
      ? 'border-[#F59E0B]/85 shadow-[0_0_14px_rgba(245,158,11,0.28)]'
      : 'border-[#38BDF8]/80 shadow-[0_0_14px_rgba(56,189,248,0.26)]';

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`Temps restant : ${displaySeconds} secondes`}
      data-testid="time-attack-ring"
      className={`relative flex items-center justify-center w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-full bg-[#041E32] border-2 shrink-0 transition-colors ${outerBorder}`}
    >
      <svg
        viewBox="0 0 72 72"
        className="w-full h-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="#05243C"
          stroke="#0E3A56"
          strokeWidth={strokeWidth}
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 110ms linear, stroke 200ms ease' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none select-none">
        <span
          data-testid="time-attack-seconds"
          className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums tracking-tight ${textColor}`}
        >
          {displaySeconds}
        </span>
        <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#7DD3FC] mt-0.5">
          SEC
        </span>
      </div>
    </div>
  );
};
