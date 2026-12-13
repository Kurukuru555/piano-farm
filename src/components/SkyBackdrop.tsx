import React from 'react';
import { SkyPhase } from '../types/game';

interface SkyBackdropProps {
  phase: SkyPhase;
}

const SKY_GRADIENTS: Record<SkyPhase, string> = {
  morning: 'from-sky-300 via-sky-200 to-amber-100',
  day: 'from-sky-400 via-sky-200 to-emerald-100',
  sunset: 'from-indigo-400 via-orange-300 to-amber-200',
  dusk: 'from-indigo-800 via-purple-700 to-orange-400',
  night: 'from-slate-950 via-indigo-950 to-slate-900',
};

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({ phase }) => {
  const isNight = phase === 'night';
  const isDusk = phase === 'dusk';
  const isSunset = phase === 'sunset';

  return (
    <div
      className={`pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b transition-colors duration-1000 ${SKY_GRADIENTS[phase]}`}
      aria-hidden="true"
    >
      {/* Stars at dusk / night */}
      {(isNight || isDusk) && (
        <div className="absolute inset-0 overflow-hidden">
          {[
            { top: '8%', left: '12%', size: 3, delay: '0s' },
            { top: '14%', left: '34%', size: 2, delay: '0.6s' },
            { top: '6%', left: '62%', size: 3, delay: '1.2s' },
            { top: '18%', left: '82%', size: 2.5, delay: '0.3s' },
            { top: '24%', left: '22%', size: 2, delay: '1.5s' },
            { top: '11%', left: '48%', size: 2, delay: '0.9s' },
            { top: '22%', left: '70%', size: 3, delay: '0.4s' },
          ].map((s, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-amber-100 animate-pulse"
              style={{
                top: s.top,
                left: s.left,
                width: `${s.size}px`,
                height: `${s.size}px`,
                animationDelay: s.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Sun or Moon */}
      <div className="mx-auto max-w-md relative h-44 overflow-hidden">
        {isNight ? (
          <div className="absolute right-6 top-6 w-12 h-12 rounded-full bg-amber-200 shadow-[0_0_28px_rgba(253,230,138,0.65)]">
            <div className="absolute -right-1.5 -top-1 w-10 h-10 rounded-full bg-indigo-950" />
          </div>
        ) : (
          <div
            className={`absolute right-6 transition-all duration-1000 rounded-full ${
              isDusk
                ? 'top-20 w-12 h-12 bg-orange-400 shadow-[0_0_32px_rgba(251,146,60,0.7)]'
                : isSunset
                  ? 'top-14 w-14 h-14 bg-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.8)]'
                  : 'top-5 w-14 h-14 bg-yellow-200 shadow-[0_0_45px_rgba(254,240,138,0.9)]'
            }`}
          />
        )}

        {/* Soft clouds */}
        {!isNight && (
          <>
            <div className="absolute left-6 top-10 w-20 h-6 rounded-full bg-white/55 blur-[1px]" />
            <div className="absolute left-12 top-7 w-10 h-6 rounded-full bg-white/60 blur-[1px]" />
            <div className="absolute right-24 top-16 w-16 h-5 rounded-full bg-white/45 blur-[1px]" />
          </>
        )}
      </div>

      {/* Rolling farm hills at bottom */}
      <div
        className={`absolute bottom-0 inset-x-0 h-44 rounded-t-[45%] transition-colors duration-1000 ${
          isNight
            ? 'bg-emerald-950/85'
            : isDusk
              ? 'bg-emerald-900/70'
              : isSunset
                ? 'bg-lime-800/45'
                : 'bg-emerald-400/35'
        }`}
      />
    </div>
  );
};
