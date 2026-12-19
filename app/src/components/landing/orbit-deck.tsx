'use client';

import { Billboard, Float, OrbitControls, RoundedBox, Sparkles } from '@react-three/drei';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import { ORBIT_DECK_FEATURES, type OrbitDeckFeature } from './orbit-deck-data';

const CYAN = '#1BE5EE';
const VIOLET = '#A272FF';
const TILE_COLOR = '#0c1626';

const TILE_RING_RADIUS = 2.6;
const TILE_RING_OFFSET = Math.PI / 5;
const TILE_REST_EMISSIVE = 0.22;
const TILE_HOVER_EMISSIVE = 1.1;
const TILE_ACTIVE_EMISSIVE = 1.5;
const CLICK_TOLERANCE_PX = 8;
const POINTER_TILT_RAD = 0.06;

export type OrbitDeckProps = {
  active: number;
  hovered: number | null;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
  onOpen?: (index: number) => void;
};

type DeckSceneProps = OrbitDeckProps & {
  reducedMotion: boolean;
};

type FeatureTileProps = {
  feature: OrbitDeckFeature;
  index: number;
  active: boolean;
  hovered: boolean;
  reducedMotion: boolean;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
  onOpen?: (index: number) => void;
};

/** Decorative overlays on the tile face must never steal pointer events from the card. */
function noRaycast() {
  return null;
}

function tilePosition(index: number): [number, number, number] {
  const angle = (index / ORBIT_DECK_FEATURES.length) * Math.PI * 2 + TILE_RING_OFFSET;
  return [
    Math.sin(angle) * TILE_RING_RADIUS,
    Math.sin(index * 1.75) * 0.26,
    Math.cos(angle) * TILE_RING_RADIUS
  ];
}

function FeatureTile({
  feature,
  index,
  active,
  hovered,
  reducedMotion,
  onHover,
  onSelect,
  onOpen
}: FeatureTileProps) {
  const tileRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);

    const material = materialRef.current;
    if (material) {
      const target = active
        ? TILE_ACTIVE_EMISSIVE
        : hovered
          ? TILE_HOVER_EMISSIVE
          : TILE_REST_EMISSIVE;
      material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, target, 6, dt);
    }

    const tile = tileRef.current;
    if (tile) {
      const targetScale = active ? 1.16 : hovered ? 1.07 : 1;
      tile.scale.setScalar(THREE.MathUtils.damp(tile.scale.x, targetScale, 8, dt));
      const targetLift = active ? 0.14 : hovered ? 0.07 : 0;
      tile.position.y = THREE.MathUtils.damp(tile.position.y, targetLift, 8, dt);
    }
  });

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    pointerDownRef.current = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(index);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (document.body.style.cursor === 'pointer') document.body.style.cursor = '';
    onHover(null);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const start = pointerDownRef.current;
    pointerDownRef.current = null;

    // A drag that started on a card belongs to OrbitControls, not to selection.
    if (start) {
      const moved = Math.hypot(
        event.nativeEvent.clientX - start.x,
        event.nativeEvent.clientY - start.y
      );
      if (moved > CLICK_TOLERANCE_PX) return;
    }

    if (active) onOpen?.(index);
    else onSelect(index);
  };

  const [x, y, z] = tilePosition(index);

  return (
    <group position={[x, y, z]}>
      <Float enabled={!reducedMotion} speed={1} rotationIntensity={0.15} floatIntensity={0.35}>
        <Billboard>
          <group ref={tileRef}>
            <RoundedBox
              args={[1.55, 0.98, 0.08]}
              radius={0.14}
              smoothness={4}
              onPointerDown={handlePointerDown}
              onPointerOver={handlePointerOver}
              onPointerOut={handlePointerOut}
              onClick={handleClick}
            >
              <meshPhysicalMaterial
                ref={materialRef}
                color={TILE_COLOR}
                metalness={0.35}
                roughness={0.18}
                clearcoat={1}
                transparent
                opacity={0.82}
                emissive={feature.color}
                emissiveIntensity={TILE_REST_EMISSIVE}
              />
            </RoundedBox>

            {/* Flat card-face accents: a token dot and two faint text bars. */}
            <mesh position={[-0.56, 0.28, 0.046]} raycast={noRaycast}>
              <circleGeometry args={[0.085, 24]} />
              <meshBasicMaterial color={feature.color} toneMapped={false} />
            </mesh>
            <mesh position={[0.06, 0.2, 0.046]} raycast={noRaycast}>
              <planeGeometry args={[0.72, 0.075]} />
              <meshBasicMaterial color='#eef4fb' transparent opacity={0.32} toneMapped={false} />
            </mesh>
            <mesh position={[-0.08, 0, 0.046]} raycast={noRaycast}>
              <planeGeometry args={[0.88, 0.06]} />
              <meshBasicMaterial color='#eef4fb' transparent opacity={0.16} toneMapped={false} />
            </mesh>
          </group>
        </Billboard>
      </Float>
    </group>
  );
}

function DeckScene({ active, hovered, onHover, onSelect, onOpen, reducedMotion }: DeckSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Group>(null);
  const ringBRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  // Keep the tile ring and outer orbit ring inside the visible width at any
  // aspect ratio, accounting for perspective growth of near-side cards.
  const fitScale = Math.min(1, viewport.width / 8.4);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    const root = rootRef.current;
    if (root) {
      root.rotation.y = THREE.MathUtils.damp(
        root.rotation.y,
        state.pointer.x * POINTER_TILT_RAD,
        4,
        dt
      );
      root.rotation.x = THREE.MathUtils.damp(
        root.rotation.x,
        -state.pointer.y * POINTER_TILT_RAD,
        4,
        dt
      );
      root.scale.setScalar(fitScale);
    }

    const core = coreRef.current;
    if (core) {
      const rate = reducedMotion ? 0.05 : 0.22;
      core.rotation.y += dt * rate;
      core.rotation.x += dt * rate * 0.4;
    }

    if (ringARef.current) ringARef.current.rotation.y += dt * (reducedMotion ? 0 : 0.1);
    if (ringBRef.current) ringBRef.current.rotation.y -= dt * (reducedMotion ? 0 : 0.07);
  });

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 6]} intensity={1.8} color='#dff6ff' />
      <pointLight position={[0, 0.6, 1.9]} color={CYAN} intensity={28} distance={14} decay={2} />
      <pointLight
        position={[-3.6, 2.4, -2.6]}
        color={VIOLET}
        intensity={16}
        distance={16}
        decay={2}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.08}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI / 2 - 0.5}
        maxPolarAngle={Math.PI / 2 + 0.55}
      />

      <group ref={rootRef} scale={fitScale}>
        <Sparkles
          count={60}
          scale={[8, 5, 6]}
          size={2}
          speed={reducedMotion ? 0 : 0.3}
          opacity={0.5}
          color='#8eeeff'
        />

        {/* Glowing core at origin. */}
        <group ref={coreRef}>
          <mesh>
            <icosahedronGeometry args={[0.55, 2]} />
            <meshPhysicalMaterial
              color='#0a1424'
              metalness={0.55}
              roughness={0.2}
              clearcoat={1}
              emissive={CYAN}
              emissiveIntensity={0.85}
            />
          </mesh>
          <mesh scale={1.22}>
            <icosahedronGeometry args={[0.55, 2]} />
            <meshBasicMaterial
              color={CYAN}
              transparent
              opacity={0.1}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh scale={1.5}>
            <icosahedronGeometry args={[0.55, 1]} />
            <meshBasicMaterial
              color={VIOLET}
              wireframe
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Two thin orbit rings, tilted so their slow precession is visible. */}
        <group ref={ringARef}>
          <mesh rotation={[Math.PI / 2 + 0.2, 0, 0.14]}>
            <torusGeometry args={[2.9, 0.008, 8, 180]} />
            <meshStandardMaterial
              color={CYAN}
              emissive={CYAN}
              emissiveIntensity={1.1}
              transparent
              opacity={0.55}
              toneMapped={false}
            />
          </mesh>
        </group>
        <group ref={ringBRef}>
          <mesh rotation={[Math.PI / 2 - 0.16, 0.1, -0.1]}>
            <torusGeometry args={[3.5, 0.008, 8, 180]} />
            <meshStandardMaterial
              color={VIOLET}
              emissive={VIOLET}
              emissiveIntensity={1.1}
              transparent
              opacity={0.42}
              toneMapped={false}
            />
          </mesh>
        </group>

        {ORBIT_DECK_FEATURES.map((feature, index) => (
          <FeatureTile
            key={feature.name}
            feature={feature}
            index={index}
            active={active === index}
            hovered={hovered === index}
            reducedMotion={reducedMotion}
            onHover={onHover}
            onSelect={onSelect}
            onOpen={onOpen}
          />
        ))}
      </group>
    </>
  );
}

export default function OrbitDeck({ active, hovered, onHover, onSelect, onOpen }: OrbitDeckProps) {
  const reducedMotion = useReducedMotion() === true;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  // Pause the render loop when the hero scrolls out of view.
  useEffect(() => {
    const node = wrapRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (!entry.isIntersecting) {
          document.body.style.cursor = '';
          onHover(null);
        }
      },
      { rootMargin: '160px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onHover]);

  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    []
  );

  return (
    <div ref={wrapRef} className='relative h-full w-full'>
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0.4, 6.4], fov: 42 }}
        frameloop={inView ? 'always' : 'never'}
      >
        <DeckScene
          active={active}
          hovered={hovered}
          reducedMotion={reducedMotion}
          onHover={onHover}
          onSelect={onSelect}
          onOpen={onOpen}
        />
      </Canvas>
    </div>
  );
}
