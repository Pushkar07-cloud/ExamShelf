import { useEffect, useRef, useState } from 'react';
import './FlipCard.css';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function FlipCard({
  front = null,
  back = null,
  flipped,
  defaultFlipped = false,
  onFlipChange,
  axis = 'y',
  flipOnClick = true,
  tilt = true,
  tiltMax = 12,
  glare = true,
  glareOpacity = 0.22,
  hoverScale = 1.03,
  perspective = 1100,
  width = 300,
  height = 400,
  radius = 22,
  background = '#1c1c1e',
  color = '#f5f5f5',
  shadow = true,
  shadowColor = '#000000',
  shadowOpacity = 0.45,
  disabled = false,
  ariaLabel = 'Flip card',
  className = ''
}) {
  const controlled = flipped !== undefined;
  const [inner, setInner] = useState(defaultFlipped);
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  );
  const [tilting, setTilting] = useState(false);
  const shown = controlled ? flipped : inner;
  const rootRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const resetTilt = () => {
    const el = rootRef.current;
    if (!el) return;
    setTilting(false);
    el.style.setProperty('--fc-rx', '0deg');
    el.style.setProperty('--fc-ry', '0deg');
    el.style.setProperty('--fc-scale', '1');
    el.style.setProperty('--fc-sheen', '0');
  };

  const toggle = () => {
    if (disabled) return;
    const next = !shown;
    if (!controlled) setInner(next);
    onFlipChange?.(next);
  };

  const onPointerMove = e => {
    if (!tilt || reduce || disabled || e.pointerType === 'touch') return;
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    setTilting(true);
    el.style.setProperty('--fc-rx', `${((0.5 - py) * 2 * tiltMax).toFixed(2)}deg`);
    el.style.setProperty('--fc-ry', `${((px - 0.5) * 2 * tiltMax).toFixed(2)}deg`);
    el.style.setProperty('--fc-gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--fc-gy', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--fc-scale', String(hoverScale));
    el.style.setProperty('--fc-sheen', '1');
  };

  return (
    <div
      ref={rootRef}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={shown}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={`flip-card${className ? ` ${className}` : ''}`}
      data-axis={axis}
      data-flipped={shown ? '' : undefined}
      data-tilting={tilting ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-fade={reduce ? (shown ? 'back' : 'front') : undefined}
      onClick={() => { if (flipOnClick) toggle(); }}
      onKeyDown={e => {
        if (disabled || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        if (!e.repeat) toggle();
      }}
      onPointerMove={onPointerMove}
      onPointerEnter={e => {
        if (!reduce && !disabled && e.pointerType !== 'touch') {
          rootRef.current?.style.setProperty('--fc-scale', String(hoverScale));
        }
      }}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      onDragStart={e => e.preventDefault()}
      style={{
        '--fc-w': `${width}px`,
        '--fc-h': `${height}px`,
        '--fc-radius': `${radius}px`,
        '--fc-perspective': `${perspective}px`,
        '--fc-bg': background,
        '--fc-ink': color,
        '--fc-shadow': shadowColor,
        '--fc-shadow-o': shadowOpacity,
        '--fc-glare': glareOpacity
      }}
    >
      {shadow ? <span className="flip-card__shadow" aria-hidden="true" /> : null}
      <div className="flip-card__rotor">
        <div className="flip-card__face flip-card__face--front" aria-hidden={shown} inert={shown}>
          {front}
          {glare ? <span className="flip-card__glare" aria-hidden="true" /> : null}
        </div>
        <div className="flip-card__face flip-card__face--back" aria-hidden={!shown} inert={!shown}>
          {back}
          {glare ? <span className="flip-card__glare" aria-hidden="true" /> : null}
        </div>
      </div>
    </div>
  );
}
