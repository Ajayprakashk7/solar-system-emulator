import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { SphereGeometry } from 'three';
import { getOptimalSettings, FPSMonitor } from './utils/performanceOptimizer';
import { useSimulationClock } from './contexts/SimulationClockContext';
import { createVisualOrbitPath } from './lib/orbitalMechanics';
import bodies from './lib/planetsData';
import SimulationClock from './motion/SimulationClock';
import CameraController, { distances, radii } from './motion/CameraController';
import FlightCamera from './motion/FlightCamera';
import Globe from './celestial/Globe';
import CelestialSky from './celestial/CelestialSky';
import AsteroidBelt from './celestial/AsteroidBelt';
import Moons from './celestial/Moons';

// Loading the JavaScript does not mean the canvas has drawn a planet yet.
// Check the previous frame and unmount this listener once the view is ready.
function FirstFrame({ onReady }) {
  useFrame(({ gl }) => {
    if (gl.info.render.triangles > 0) onReady();
  });
  return null;
}

// Allow a sustained slow device to reduce the 3D buffer independently of
// the HUD. A bounded step and cooldown avoid resolution changes on hitches.
function FlightQuality({ limit, tier }) {
  const monitor = useRef(null);
  useFrame(({ gl }, delta) => {
    if (!monitor.current) {
      monitor.current = new FPSMonitor({
        targetFPS: 52,
        sampleSize: 72,
        onDowngrade: () => {
          const floor = tier === 'low' ? 0.84 : 1;
          const ratio = gl.getPixelRatio();
          if (ratio > floor) limit(Math.max(floor, ratio - 0.25));
        },
      });
    }
    if (delta > 0.12 || document.hidden) {
      monitor.current.lastTime = 0;
      return;
    }
    monitor.current.tick(performance.now());
  });
  return null;
}

function Orbit({ body }) {
  const { initialJulianDate, currentJulianDateRef } = useSimulationClock();
  const epoch = useRef(initialJulianDate);
  const geometry = useRef();
  const path = useMemo(
    () => createVisualOrbitPath(body.name, distances[body.id], 384, initialJulianDate),
    [body, initialJulianDate],
  );
  useFrame(() => {
    const day = currentJulianDateRef.current;
    if (Math.abs(day - epoch.current) < 365.25) return;
    epoch.current = day;
    const attr = geometry.current.attributes.position;
    attr.array.set(createVisualOrbitPath(body.name, distances[body.id], 384, day));
    attr.needsUpdate = true;
    geometry.current.computeBoundingSphere();
  });
  return (
    <line>
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[path, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#cec4b8" transparent opacity={0.38} depthWrite={false} />
    </line>
  );
}

function Stage({ body, details, pick, settings, paths, ...props }) {
  const Camera = props.immersive ? FlightCamera : CameraController;
  const worldRef = useRef();
  const guidesRef = useRef();
  const objectsRef = useRef([]);
  // Share three meshes' worth of vertices across the entire system. Changing
  // apparent size never rebuilds geometry or remounts a planet's texture.
  const spheres = useMemo(
    () => [20, 48, settings.tier === 'low' ? 88 : 144].map((n) => new SphereGeometry(1, n, n / 2)),
    [settings.tier],
  );
  useEffect(() => () => spheres.forEach((sphere) => sphere.dispose()), [spheres]);
  return (
    <>
      <SimulationClock />
      <Camera
        {...props}
        body={body}
        details={details}
        worldRef={worldRef}
        objectsRef={objectsRef}
        guidesRef={guidesRef}
      />
      <CelestialSky
        preload={!body}
        immersive={props.immersive}
        namesRef={props.starNamesRef}
        objectsRef={objectsRef}
        labelsRef={props.labelsRef}
      />
      <ambientLight intensity={1.1} />
      <directionalLight position={[-4, 2, 3]} intensity={2.4} />
      <group ref={worldRef}>
        <group ref={guidesRef}>
          {paths && bodies.slice(1).map((b) => <Orbit key={b.id} body={b} />)}
          <group scale={1.93}>
            <AsteroidBelt asteroidCount={settings.asteroidCount * 2} />
          </group>
        </group>
        {bodies.map((b) => (
          <group
            key={b.id}
            ref={(node) => {
              objectsRef.current[b.id] = node;
            }}
            userData={{ coords: [0, 0, 0] }}
            scale={radii[b.id]}
          >
            <Suspense fallback={null}>
              <Globe
                body={b}
                target={body ?? props.target}
                controls={props.controls}
                textureQuality={settings.textureQuality}
                sunlight={props.sunlight}
                spheres={spheres}
                objectRef={objectsRef}
                onPick={(e) => {
                  if (e.delta > 5 || (body && b !== body) || !objectsRef.current[b.id]?.visible)
                    return;
                  e.stopPropagation();
                  pick(b, b === body);
                }}
              />
            </Suspense>
            {body === b && (details || props.showSatellites) && (
              <Suspense fallback={null}>
                <group rotation-z={b.tilt} scale={1 / b.radius}>
                  <Moons planetData={b} planetName={b.name} moons={b.moons} sphereSegments={32} />
                </group>
              </Suspense>
            )}
          </group>
        ))}
      </group>
    </>
  );
}

export default function Orrery(props) {
  const [settings, setSettings] = useState(() => getOptimalSettings());
  const [limit, setLimit] = useState(2);
  const dpr = props.immersive ? Math.min(limit, settings.pixelRatio) : settings.pixelRatio;
  return (
    <Canvas
      onCreated={({ gl }) => setSettings(getOptimalSettings(gl.getContext()))}
      frameloop={props.obscured ? 'demand' : 'always'}
      orthographic
      flat
      camera={{ position: [0, 0, 100], near: 0.01, far: 220 }}
      dpr={dpr}
      gl={{ alpha: true, antialias: settings.antialias, powerPreference: settings.powerPreference }}
    >
      {props.onReady && <FirstFrame onReady={props.onReady} />}
      {props.immersive && <FlightQuality limit={setLimit} tier={settings.tier} />}
      <Stage {...props} settings={settings} />
    </Canvas>
  );
}
