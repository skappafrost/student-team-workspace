'use client';

import * as React from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
  type MotionStyle
} from 'motion/react';
import { cn } from '@/lib/utils';

const MAX_TILT_DEG = 6;
const PERSPECTIVE_PX = 1200;

type TiltCardProps = Omit<HTMLMotionProps<'div'>, 'style' | 'children'> & {
  children: React.ReactNode;
  maxTilt?: number;
  style?: MotionStyle;
};

/**
 * Orbit perspective tilt card.
 *
 * Pointer position over the card feeds two motion values (rotateX / rotateY,
 * clamped to ±6° by default) that are smoothed by `useSpring` and rendered with
 * `transformPerspective: 1200px`. The effect is disabled for reduced-motion
 * users and coarse pointers (touch), where the card renders flat.
 */
export default function TiltCard({
  children,
  className,
  maxTilt = MAX_TILT_DEG,
  style,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...props
}: TiltCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [coarsePointer, setCoarsePointer] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarsePointer(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const enabled = !prefersReducedMotion && !coarsePointer;

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 180, damping: 20, mass: 0.4 });
  const springY = useSpring(rotateY, { stiffness: 180, damping: 20, mass: 0.4 });

  const reset = React.useCallback(() => {
    rotateX.set(0);
    rotateY.set(0);
  }, [rotateX, rotateY]);

  React.useEffect(() => {
    if (!enabled) reset();
  }, [enabled, reset]);

  const handlePointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      if (!enabled) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const offsetX = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
      const offsetY = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
      rotateX.set(offsetY * maxTilt * 2);
      rotateY.set(-offsetX * maxTilt * 2);
    },
    [enabled, maxTilt, onPointerMove, rotateX, rotateY]
  );

  const handlePointerLeave = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(event);
      reset();
    },
    [onPointerLeave, reset]
  );

  const handlePointerCancel = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerCancel?.(event);
      reset();
    },
    [onPointerCancel, reset]
  );

  return (
    <motion.div
      {...props}
      className={cn(
        'relative h-full [transform-style:preserve-3d] will-change-transform',
        className
      )}
      style={{
        ...style,
        rotateX: springX,
        rotateY: springY,
        transformPerspective: PERSPECTIVE_PX
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerCancel}
    >
      {children}
    </motion.div>
  );
}
