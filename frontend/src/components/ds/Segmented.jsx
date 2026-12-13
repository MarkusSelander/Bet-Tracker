import { useLayoutEffect, useRef } from 'react';
import { cn } from '../../lib/utils';

/**
 * Segmented control with roving focus: Tab enters once, arrow keys move between options.
 * Options: { value, label, icon?, testId?, ariaLabel? }.
 */
export default function Segmented({ options, value, onChange, label, size = 'md', className, testId }) {
  const refs = useRef([]);
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );

  const track = useRef(null);
  useLayoutEffect(() => {
    const button = refs.current[activeIndex];
    const indicator = track.current;
    if (!button || !indicator) return undefined;
    const align = () => {
      indicator.style.width = `${button.offsetWidth}px`;
      indicator.style.transform = `translateX(${button.offsetLeft}px)`;
    };
    align();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(align);
    refs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, [activeIndex, options.length]);

  const move = (event, index) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = null;
    if (event.key in keys) next = (index + keys[event.key] + options.length) % options.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = options.length - 1;
    if (next == null) return;
    event.preventDefault();
    refs.current[next]?.focus();
    onChange(options[next].value);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-testid={testId}
      className={cn('relative inline-flex items-center rounded-lg border border-border bg-sunken p-0.5', className)}
    >
      <span ref={track} className="segment-track" aria-hidden="true" />
      {options.map((option, index) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.ariaLabel}
            tabIndex={index === activeIndex ? 0 : -1}
            data-testid={option.testId}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/70',
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]',
              active ? 'text-primary-strong' : 'text-text-secondary hover:text-text-primary'
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
