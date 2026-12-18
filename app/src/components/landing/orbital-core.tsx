'use client';

import { Float } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

// Hex approximations of the Orbit tokens (oklch(0.84 0.14 200) cyan,
// oklch(0.67 0.21 295) violet, oklch(0.83 0.14 75) warm) — WebGL uniforms
// and three.js colours cannot consume oklch() strings directly.
const CYAN = '#1be5ee';
const VIOLET = '#a272ff';
const WARM = '#fcb953';

const PARTICLE_COUNT = 1200;

const VERTEX_SHADER = `
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const FRAGMENT_SHADER = `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;

varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vViewDir);
  float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);
  float wave = 0.5 + 0.5 * sin(uTime * 0.8 + n.y * 3.0);
  vec3 tint = mix(uColorA, uColorB, smoothstep(-0.7, 0.7, n.y + 0.25 * sin(uTime * 0.3)));
  vec3 color = tint * (0.16 + 0.95 * rim) + uColorA * rim * (0.35 + 0.25 * wave);
  gl_FragColor = vec4(color, clamp(0.2 + rim, 0.0, 1.0));
}
`;

function buildParticles(): THREE.BufferGeometry {
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const cyan = new THREE.Color(CYAN);
  const violet = new THREE.Color(VIOLET);
  const mixed = new THREE.Color();

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    let x: number;
    let y: number;
    let z: number;

    if (i < 950) {
      // Main orbital ring: a wide, shallow band of dust.
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.15 + (Math.random() - 0.5) * 1.15;
      x = Math.cos(angle) * radius;
      y = (Math.random() - 0.5) * 0.32;
      z = Math.sin(angle) * radius;
    } else {
      // Faint spherical halo of stray particles around the core.
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 1.8 + Math.random() * 1.6;
      x = radius * Math.sin(phi) * Math.cos(theta);
      y = radius * Math.cos(phi) * 0.55;
      z = radius * Math.sin(phi) * Math.sin(theta);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    mixed.copy(cyan).lerp(violet, Math.random());
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function OrbitalScene() {
  const rootRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);
  const shellRef = useRef<THREE.LineSegments>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);
  const pointer = useRef({ x: 0, y: 0 });

  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(CYAN) },
          uColorB: { value: new THREE.Color(VIOLET) }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide
      }),
    []
  );

  const edgeGeometries = useMemo(() => {
    const buildEdges = (radius: number, detail: number) => {
      const base = new THREE.IcosahedronGeometry(radius, detail);
      const edges = new THREE.EdgesGeometry(base);
      base.dispose();
      return edges;
    };
    return {
      inner: buildEdges(1.52, 1),
      outer: buildEdges(1.98, 0)
    };
  }, []);

  const particleGeometry = useMemo(buildParticles, []);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(
    () => () => {
      haloMaterial.dispose();
      edgeGeometries.inner.dispose();
      edgeGeometries.outer.dispose();
      particleGeometry.dispose();
    },
    [haloMaterial, edgeGeometries, particleGeometry]
  );

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const step = Math.min(delta, 0.05);
    const damp = 1 - Math.exp(-4.5 * step);
    haloMaterial.uniforms.uTime.value = time;

    const root = rootRef.current;
    if (root) {
      // Pointer parallax layered over a slow idle sway.
      root.rotation.y = THREE.MathUtils.lerp(
        root.rotation.y,
        pointer.current.x * 0.38 + Math.sin(time * 0.12) * 0.12,
        damp
      );
      root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, pointer.current.y * 0.28, damp);
      root.position.x = THREE.MathUtils.lerp(root.position.x, pointer.current.x * 0.18, damp);
      root.position.y = THREE.MathUtils.lerp(root.position.y, -pointer.current.y * 0.12, damp);
    }

    if (ringRef.current) {
      ringRef.current.rotation.y += step * 0.12;
      ringRef.current.rotation.z = 0.18 + Math.sin(time * 0.2) * 0.04;
    }

    if (shellRef.current) {
      shellRef.current.rotation.y -= step * 0.08;
      shellRef.current.rotation.x = Math.sin(time * 0.16) * 0.08;
    }

    if (haloRef.current) {
      haloRef.current.scale.setScalar(1 + Math.sin(time * 1.15) * 0.025);
    }

    const keyLight = keyLightRef.current;
    if (keyLight) {
      keyLight.position.x = THREE.MathUtils.lerp(
        keyLight.position.x,
        3.6 + pointer.current.x * 2.2,
        damp
      );
      keyLight.position.y = THREE.MathUtils.lerp(
        keyLight.position.y,
        2.6 - pointer.current.y * 1.8,
        damp
      );
    }
  });

  return (
    <group ref={rootRef}>
      {/* Three lights, no shadow maps: cyan key, violet rim, warm fill. */}
      <pointLight
        ref={keyLightRef}
        position={[3.6, 2.6, 4.2]}
        color={CYAN}
        intensity={55}
        distance={20}
        decay={2}
      />
      <pointLight
        position={[-4.2, -1.8, 2.4]}
        color={VIOLET}
        intensity={48}
        distance={20}
        decay={2}
      />
      <directionalLight position={[0, -3.5, 3.2]} color={WARM} intensity={2.2} />

      <Float
        speed={1.3}
        rotationIntensity={0.35}
        floatIntensity={0.55}
        floatingRange={[-0.15, 0.15]}
      >
        <group>
          {/* Faceted inner crystal, lit by the three-light rig. */}
          <mesh>
            <icosahedronGeometry args={[0.86, 1]} />
            <meshStandardMaterial
              color='#0b1b30'
              metalness={0.6}
              roughness={0.28}
              emissive={CYAN}
              emissiveIntensity={0.22}
              flatShading
            />
          </mesh>

          {/* Fresnel halo shell: rim glows cyan-to-violet, additive. */}
          <mesh ref={haloRef} material={haloMaterial}>
            <icosahedronGeometry args={[1.08, 4]} />
          </mesh>

          {/* Wireframe edge shells rotating in opposite directions. */}
          <lineSegments ref={shellRef} geometry={edgeGeometries.inner}>
            <lineBasicMaterial
              color={CYAN}
              transparent
              opacity={0.32}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>
          <lineSegments geometry={edgeGeometries.outer} rotation={[0.4, 0.2, 0]}>
            <lineBasicMaterial
              color={VIOLET}
              transparent
              opacity={0.16}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </lineSegments>
        </group>
      </Float>

      {/* Thin orbital ring + particle dust (1200 points, under the 1500 cap). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.35, 0.006, 8, 160]} />
        <meshBasicMaterial
          color={CYAN}
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <group ref={ringRef} rotation={[0.22, 0, 0.18]}>
        <points geometry={particleGeometry}>
          <pointsMaterial
            size={0.032}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.85}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>
    </group>
  );
}

export default function OrbitalCore() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const [compact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    const element = wrapRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setActive(entry.isIntersecting);
      },
      { rootMargin: '120px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className='h-full w-full'>
      <Canvas
        dpr={compact ? [1, 1.35] : [1, 1.75]}
        frameloop={active ? 'always' : 'never'}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        camera={{ position: [0, 0, compact ? 10.5 : 7.2], fov: 42, near: 0.1, far: 60 }}
        style={{ background: 'transparent' }}
      >
        <OrbitalScene />
      </Canvas>
    </div>
  );
}
