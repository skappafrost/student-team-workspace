'use client';

import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

const COUNT_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Animated count-up for stat numbers.
 *
 * Server-renders the final value (no JS / SSR has the real number), then on the
 * client animates from the previous value to the new one with motion's
 * imperative `animate()`. When `prefers-reduced-motion` is set the value is
 * written statically.
 */
export function CountUp({
  value,
  duration = 0.9,
  className
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const fromRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const format = (n: number) => Math.round(n).toLocaleString();

    if (prefersReducedMotion) {
      fromRef.current = value;
      node.textContent = format(value);
      return;
    }

    const from = fromRef.current;
    if (from === value) {
      node.textContent = format(value);
      return;
    }

    const controls = animate(from, value, {
      duration,
      ease: COUNT_EASE,
      onUpdate: (latest) => {
        fromRef.current = latest;
        node.textContent = format(latest);
      },
      onComplete: () => {
        fromRef.current = value;
        node.textContent = format(value);
      }
    });

    return () => controls.stop();
  }, [value, duration, prefersReducedMotion]);

  return (
    <span ref={ref} className={className}>
      {value.toLocaleString()}
    </span>
  );
}
