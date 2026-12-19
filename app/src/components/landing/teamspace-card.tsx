'use client';

import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent } from 'react';

/** Pointer tilt limits (degrees) added on top of the resting 3D pose. */
const TILT_X_DEG = 6;
const TILT_Y_DEG = 10;
/** Per-frame easing factor for the rAF tilt loop. */
const TILT_EASE = 0.12;
/** Distance below which the eased tilt snaps to its target and the loop stops. */
const TILT_EPSILON = 0.02;

type Tilt = { x: number; y: number };

const REST_TILT: Tilt = { x: 0, y: 0 };

function clampUnit(value: number) {
  return Math.max(-1, Math.min(1, value));
}

export default function TeamspaceCard() {
  const reduceMotion = useReducedMotion() === true;
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const targetRef = useRef<Tilt>({ ...REST_TILT });
  const currentRef = useRef<Tilt>({ ...REST_TILT });

  const applyTilt = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;

    card.style.setProperty('--tilt-x', `${currentRef.current.x.toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${currentRef.current.y.toFixed(2)}deg`);
  }, []);

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (frameRef.current !== null) return;

    const step = () => {
      const current = currentRef.current;
      const target = targetRef.current;

      current.x += (target.x - current.x) * TILT_EASE;
      current.y += (target.y - current.y) * TILT_EASE;

      const settled =
        Math.abs(target.x - current.x) < TILT_EPSILON &&
        Math.abs(target.y - current.y) < TILT_EPSILON;

      if (settled) {
        current.x = target.x;
        current.y = target.y;
      }

      applyTilt();
      frameRef.current = settled ? null : requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
  }, [applyTilt]);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (reduceMotion || event.pointerType === 'touch') return;

      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = clampUnit(((event.clientX - rect.left) / rect.width) * 2 - 1);
      const ny = clampUnit(((event.clientY - rect.top) / rect.height) * 2 - 1);

      // Press-where-you-point: the side under the cursor dips away from the viewer.
      targetRef.current = { x: -ny * TILT_X_DEG, y: nx * TILT_Y_DEG };
      startLoop();
    },
    [reduceMotion, startLoop]
  );

  const handlePointerLeave = useCallback(() => {
    if (reduceMotion) return;

    targetRef.current = { ...REST_TILT };
    startLoop();
  }, [reduceMotion, startLoop]);

  // Flatten the card if reduced motion turns on mid-session, and stop any
  // pending frame when the component unmounts.
  useEffect(() => {
    if (!reduceMotion) return;

    stopLoop();
    targetRef.current = { ...REST_TILT };
    currentRef.current = { ...REST_TILT };
    applyTilt();
  }, [applyTilt, reduceMotion, stopLoop]);

  useEffect(() => stopLoop, [stopLoop]);

  return (
    <div
      className='teamspace-card-scene relative mx-auto w-full max-w-[560px]'
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className='teamspace-card-float'>
        <div ref={cardRef} aria-hidden='true' className='teamspace-card'>
          {/* Brand glyph — top right */}
          <span className='orbit-logo-orb absolute top-6 right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full sm:top-7 sm:right-7 sm:h-12 sm:w-12'>
            <span className='h-2 w-2 rounded-full bg-white/95' />
          </span>

          {/* Metallic chip — left middle */}
          <span className='teamspace-chip absolute top-1/2 left-[8%] z-10 h-8 w-11 -translate-y-1/2 sm:h-10 sm:w-[52px]'>
            <span className='teamspace-chip-lines' />
            <span className='teamspace-chip-core' />
          </span>

          {/* Tiny desk line — bottom left */}
          <span className='absolute bottom-5 left-6 z-10 hidden text-[10px] font-medium tracking-[0.22em] text-white/35 uppercase sm:bottom-7 sm:left-8 sm:block'>
            Student Team Workspace
          </span>

          {/* Brand lockup — bottom right */}
          <span className='absolute right-6 bottom-5 z-10 block text-right sm:right-8 sm:bottom-7'>
            <span className='teamspace-card-lockup block text-lg leading-none font-semibold text-white sm:text-2xl'>
              TEAMSPACE
            </span>
            <span className='mt-2 block text-[10px] leading-none tracking-[0.28em] text-white/45 uppercase'>
              Student Edition
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
