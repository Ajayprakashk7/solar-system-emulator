import { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { getOptimalSettings } from './utils/performanceOptimizer';
import { useSimulationClock } from './contexts/SimulationClockContext';
import { createVisualOrbitPath } from './lib/orbitalMechanics';
import bodies from './lib/planetsData';
import SimulationClock from './motion/SimulationClock';
import CameraController, { distances, radii } from './motion/CameraController';
import FlightCamera from './motion/FlightCamera';
import Globe from './celestial/Globe';
import AsteroidBelt from './celestial/AsteroidBelt';
import Moons from './celestial/Moons';
import { Scene3DErrorBoundary } from './Scene3DErrorBoundary';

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
      <ambientLight intensity={1.1} />
      <directionalLight position={[-4, 2, 3]} intensity={2.4} />
      <group ref={worldRef}>
        <group ref={guidesRef}>
          {paths && bodies.slice(1).map((b) => <Orbit key={b.id} body={b} />)}
          <group scale={1.93}>
            <AsteroidBelt asteroidCount={settings.asteroidCount * 4} />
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
                sunlight={props.sunlight}
                segments={settings.tier === 'low' ? 80 : 144}
                onPick={(e) => {
                  if (e.delta > 5 || (body && b !== body)) return;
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
  return (
    <Scene3DErrorBoundary>
      <Canvas
        onCreated={({ gl }) => setSettings(getOptimalSettings(gl.getContext()))}
        orthographic
        flat
        camera={{ position: [0, 0, 100], near: 0.01, far: 220 }}
        dpr={[1, settings.pixelRatio]}
        gl={{ alpha: true, antialias: true, powerPreference: settings.powerPreference }}
      >
        <Stage {...props} settings={settings} />
      </Canvas>
    </Scene3DErrorBoundary>
  );
}
