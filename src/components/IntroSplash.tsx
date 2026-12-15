import { useEffect, useState } from 'react';

const SESSION_STORAGE_KEY = 'aaditya_intro_seen_v1';

interface IntroSplashProps {
  onRevealStart?: () => void;
  onComplete?: () => void;
}

function shouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    if (sessionStorage.getItem(SESSION_STORAGE_KEY) === '1') {
      return false;
    }
  } catch {
    // Allow graceful playback if sessionStorage is restricted
  }
  return true;
}

export function IntroSplash({ onRevealStart, onComplete }: IntroSplashProps) {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>(() =>
    shouldPlayIntro() ? 'visible' : 'done'
  );

  useEffect(() => {
    if (phase === 'done') {
      onRevealStart?.();
      onComplete?.();
      return;
    }

    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access restrictions
    }

    // Hold cinematic sequence for 3.5s, then lift upward over 0.5s (4.0s unmount)
    const liftTimer = window.setTimeout(() => {
      setPhase((current) => {
        if (current === 'visible') {
          onRevealStart?.();
          return 'exiting';
        }
        return current;
      });
    }, 3500);

    const unmountTimer = window.setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, 4000);

    return () => {
      window.clearTimeout(liftTimer);
      window.clearTimeout(unmountTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      role="presentation"
      aria-label="Aaditya Properties Introduction"
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-[#0F172A] border-b border-[#D97706]/35 ${
        isExiting
          ? 'intro-curtain-exit pointer-events-none'
          : 'translate-y-0 opacity-100'
      }`}
    >
      {/* Subtle Golden Radial Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(217, 119, 6, 0.18) 0%, rgba(217, 119, 6, 0.05) 34%, rgba(15, 23, 42, 0) 64%)',
        }}
      />

      {/* Subtle Architectural Grid Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #F59E0B 1px, transparent 1px), linear-gradient(to bottom, #F59E0B 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(circle at center, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 20%, transparent 72%)',
        }}
      />

      {/* Centered Brand & Architectural Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center max-w-3xl">
        {/* Animated Golden Architectural Skyline / Geometric House-Frame SVG */}
        <svg
          viewBox="0 0 240 108"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-48 sm:w-56 h-auto mb-6"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="aadityaGoldStroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>

          {/* Horizon baseline */}
          <line
            x1="14"
            y1="96"
            x2="226"
            y2="96"
            stroke="url(#aadityaGoldStroke)"
            strokeWidth="1.25"
            strokeLinecap="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 220, strokeDashoffset: 220, animationDelay: '0ms' }}
          />

          {/* Left skyline architectural tower */}
          <path
            d="M36 96 V52 L56 44 V96"
            stroke="url(#aadityaGoldStroke)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 140, strokeDashoffset: 140, animationDelay: '100ms' }}
          />

          {/* Right skyline architectural tower */}
          <path
            d="M184 96 V40 L204 48 V96"
            stroke="url(#aadityaGoldStroke)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 140, strokeDashoffset: 140, animationDelay: '140ms' }}
          />

          {/* Central luxury geometric house & penthouse roof frame */}
          <path
            d="M66 96 V46 L120 14 L174 46 V96"
            stroke="url(#aadityaGoldStroke)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 260, strokeDashoffset: 260, animationDelay: '60ms' }}
          />

          {/* Inner cantilevered roof beam & luxury facade frame */}
          <path
            d="M84 96 V54 H156 V96"
            stroke="#FDE68A"
            strokeOpacity="0.72"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 180, strokeDashoffset: 180, animationDelay: '220ms' }}
          />

          {/* Architectural entrance portal & mullion */}
          <path
            d="M111 96 V70 H129 V96 M120 34 V54"
            stroke="url(#aadityaGoldStroke)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="intro-svg-line"
            style={{ strokeDasharray: 120, strokeDashoffset: 120, animationDelay: '300ms' }}
          />
        </svg>

        {/* Brand Wordmark with Shimmering Gold Light Sweep */}
        <h1 className="intro-wordmark-reveal font-display text-2xl sm:text-4xl md:text-[2.75rem] font-extrabold tracking-[0.22em] leading-tight">
          <span className="intro-shimmer-text">AADITYA PROPERTIES</span>
        </h1>

        {/* Expanding Golden Hairline Divider */}
        <div
          aria-hidden="true"
          className="intro-divider-expand mt-5 h-px w-36 sm:w-48 bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent"
        />

        {/* Subtitle */}
        <p className="intro-subtitle-reveal mt-4 text-[11px] sm:text-xs font-medium tracking-[0.2em] text-slate-300/95 leading-relaxed">
          CURATED LUXURY &amp; VERIFIED REAL ESTATE &bull; PRINCIPAL BROKER: AADITYA
        </p>
      </div>
    </div>
  );
}
