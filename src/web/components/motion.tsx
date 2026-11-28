import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { cn } from '../lib/utils';

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

type GlyphReaction = { kind: 'on' | 'off'; count: number };

const orbitRadius = Math.hypot(9, 10);
const orbitStart = (Math.atan2(-10, 9) * 180) / Math.PI;
const orbitLength = 2 * Math.PI * orbitRadius;

export function NoraLogo({
  size = 32,
  mode = 'idle',
  reaction,
  className,
  progress,
  waiting = false,
}: {
  size?: number;
  mode?: 'idle' | 'thinking' | 'still' | 'bounce';
  reaction?: GlyphReaction | null;
  className?: string;
  progress?: number;
  waiting?: boolean;
}) {
  const orbiting = progress !== undefined;
  const thinking = mode === 'thinking';
  const [phase, setPhase] = useState<'rest' | 'spin' | 'settle'>(thinking ? 'spin' : 'rest');
  const live = useRef({ thinking, since: 0 });
  useEffect(() => {
    live.current = { thinking, since: performance.now() };
    if (prefersReducedMotion()) setPhase(thinking ? 'spin' : 'rest');
    else if (thinking) setPhase((current) => (current === 'rest' ? 'spin' : current));
  }, [thinking]);
  return (
    <span
      className={cn(
        'ob-glyph',
        mode === 'bounce' && !orbiting && 'ob-glyph-bounce',
        mode === 'idle' && phase === 'rest' && 'ob-glyph-pulse',
        orbiting && 'ob-glyph-orbiting',
        orbiting && (waiting ? 'ob-glyph-waiting' : progress < 1 && 'ob-glyph-receiving'),
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {orbiting && (
        <svg className="ob-glyph-progress" viewBox="0 0 32 32" aria-hidden="true">
          <circle className="ob-glyph-track" cx="16" cy="16" r={orbitRadius} fill="none" />
          {progress > 0 && (
            <circle
              className="ob-glyph-trail"
              cx="16"
              cy="16"
              r={orbitRadius}
              fill="none"
              transform={`rotate(${orbitStart} 16 16)`}
              strokeDasharray={`${orbitLength * progress} ${orbitLength}`}
            />
          )}
        </svg>
      )}
      <img
        key={reaction?.count}
        src="/nora-logo.png"
        alt=""
        width={size}
        height={size}
        data-phase={phase === 'rest' ? undefined : phase}
        data-reaction={reaction?.kind}
        onAnimationIteration={(event) => {
          if (event.animationName !== 'ob-spin' || live.current.thinking) return;
          if (performance.now() - live.current.since > 600) setPhase('settle');
        }}
        onAnimationEnd={(event) => {
          if (event.animationName === 'ob-spin-out')
            setPhase(live.current.thinking ? 'spin' : 'rest');
        }}
      />
    </span>
  );
}

export function Rise({
  show = true,
  index = 0,
  className,
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { show?: boolean; index?: number }) {
  return (
    <div
      className={cn('ob-rise', className)}
      data-show={show}
      inert={!show}
      style={{ '--rise-delay': `${index * 70}ms`, ...style } as CSSProperties}
      {...props}
    />
  );
}
