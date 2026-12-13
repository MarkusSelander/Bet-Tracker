import { useRef } from 'react';
import { useReducedMotion } from '../hooks/use-reduced-motion';
import { cn } from '../lib/utils';

// Lock only deliberate horizontal drags. Vertical scrolling and pinch zoom stay native.
const SLOP = 10;
const SWIPE_DISTANCE = 52;

export default function CalendarGrid({ onShift, className, children, ...props }) {
  const start = useRef(null);
  const reducedMotion = useReducedMotion();

  function reset({ currentTarget }) {
    start.current = null;
    currentTarget.style.removeProperty('transform');
    currentTarget.style.removeProperty('transition');
  }

  function track(event, end = false) {
    const origin = start.current;
    if (!origin) return;
    if (event.touches.length > 1) {
      reset(event);
      return;
    }
    const point = end ? event.changedTouches[0] : event.touches[0];
    const dx = point.clientX - origin.x;
    const dy = point.clientY - origin.y;
    if (Math.abs(dx) <= Math.abs(dy) * 1.4 || Math.abs(dx) < SLOP) {
      if (end || Math.abs(dy) >= SLOP) reset(event);
      return;
    }
    if (end) {
      // Prevent a synthetic click on the day where the swipe ended.
      if (event.cancelable) event.preventDefault();
      reset(event);
      if (Math.abs(dx) >= SWIPE_DISTANCE) onShift(dx < 0 ? 1 : -1);
    } else if (!reducedMotion) {
      event.currentTarget.style.transition = 'none';
      event.currentTarget.style.transform = `translateX(${24 * Math.tanh(dx / 85)}px)`;
    }
  }

  return (
    <div
      {...props}
      className={cn(
        'select-none transition-transform duration-200 ease-out [touch-action:pan-y_pinch-zoom]',
        className
      )}
      onTouchStart={(event) => {
        reset(event);
        const { touches } = event;
        if (touches.length === 1) start.current = { x: touches[0].clientX, y: touches[0].clientY };
      }}
      onTouchMove={track}
      onTouchEnd={(event) => track(event, true)}
      onTouchCancel={reset}
    >
      {children}
    </div>
  );
}
