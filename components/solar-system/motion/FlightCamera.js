import { useMemo, useRef } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { radii, updatePositions, useGestures } from './CameraController';
import { ringRadius } from '../lib/geometry.mjs';
import { placeLabels } from './placeLabels';

// A fixed spherical backdrop provides orientation cues when orbiting with the HUD hidden.
function StarField() {
  const points = useMemo(() => {
    const count = 5800;
    const xyz = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const y = ((i + 0.5) * 2) / count - 1;
      const theta = i * 2.39996323;
      const r = 140 + ((i * 43) % 80);
      const circle = Math.sqrt(1 - y * y) * r;
      xyz.set([circle * Math.cos(theta), y * r, circle * Math.sin(theta)], i * 3);
    }
    return xyz;
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[points, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={1.3}
        color="#dce6ff"
        sizeAttenuation={false}
        transparent
        opacity={0.7}
        depthWrite={false}
      />
    </points>
  );
}

export default function FlightCamera({
  worldRef,
  objectsRef,
  guidesRef,
  controls: controlsRef,
  labelsRef,
  reduced,
  target,
  touring,
}) {
  const { currentJulianDateRef } = useSimulationClock();
  const cameraRef = useRef();
  const flightRef = useRef({
    aim: new Vector3(),
    origin: new Vector3(),
    projected: new Vector3(),
    heading: 0,
    pitch: 0.48,
    distance: 0,
    start: 0,
    progress: 1,
    destination: null,
  });
  useGestures(controlsRef, false);
  useFrame(({ size: { width: w, height: h } }, delta) => {
    const flight = flightRef.current;
    const camera = cameraRef.current;
    if (!camera) return;
    const objects = objectsRef.current;
    updatePositions(objects, currentJulianDateRef.current);
    worldRef.current.rotation.set(0, 0, 0);
    const goal = objects[target?.id ?? 0].position;
    const portrait = h > w;
    const fit = Math.min(1, w / h);
    // Fit the outer orbit at any yaw, including its nearer (magnified) side.
    const overview = Math.max(36, Math.hypot(18, (41.5 * h) / w));
    const radius = target ? radii[target.id] * (target.rings ? ringRadius : 1) : 0;
    const framing = target
      ? Math.max(radius * (target.rings ? 3.4 : 4.45), (radius * 2.56) / fit)
      : overview;
    const view = controlsRef.current;
    const dt = Math.min(delta, 0.08);
    const ease = reduced ? 1 : 1 - Math.exp(-10 * dt);
    if (!flight.distance) flight.distance = overview;
    if (flight.destination !== target) {
      flight.destination = target;
      flight.start = flight.distance;
      flight.origin.copy(flight.aim);
      flight.progress = 0;
    }
    flight.progress = reduced ? 1 : Math.min(1, flight.progress + dt / 1.45);
    const t = MathUtils.smootherstep(flight.progress, 0, 1);
    flight.aim.lerpVectors(flight.origin, goal, t);
    const wanted = MathUtils.clamp(framing / view.zoom, target ? 1.65 * radius : 5, overview * 1.6);
    // Rise over the orbital plane between moving targets, then slow on approach.
    const lift = flight.origin.distanceTo(goal) * Math.sin(Math.PI * t) * 0.62;
    if (t < 1) flight.distance = MathUtils.lerp(flight.start, wanted, t) + lift;
    else flight.distance = MathUtils.lerp(flight.distance, wanted, ease);
    if (touring && !reduced) controlsRef.current.yaw += dt * 0.095;
    flight.heading = MathUtils.lerp(flight.heading, view.yaw, ease);
    const pitch = MathUtils.clamp((target ? 0.23 : 0.48) + view.pitch, -1.48, 1.48);
    flight.pitch = MathUtils.lerp(flight.pitch, pitch, ease);
    camera.position
      .setFromSphericalCoords(flight.distance, Math.PI / 2 - flight.pitch, -flight.heading)
      .add(flight.aim);
    camera.lookAt(flight.aim);
    camera.setViewOffset(w, h, 0, h * (portrait ? 0.08 : 0.045), w, h);
    camera.updateMatrixWorld();
    guidesRef.current.visible = !target || flight.distance > 13;
    for (const [id, obj] of objects.entries()) {
      const v = flight.projected.copy(obj.position).project(camera);
      const scale =
        (h * camera.projectionMatrix.elements[5]) / (2 * camera.position.distanceTo(obj.position));
      // Keep a passing foreground globe from blocking the selected destination.
      obj.visible =
        !target ||
        id === target.id ||
        t < 0.8 ||
        Math.hypot((v.x * w) / 2, (v.y * h) / 2) > radii[id] * scale + radius * scale ||
        camera.position.distanceTo(obj.position) > flight.distance;
    }
    if (target || !labelsRef.current.some(Boolean)) return;
    const positions = objects.map((obj, id) => {
      const v = flight.projected.copy(obj.position).project(camera);
      const r =
        (radii[id] * h * camera.projectionMatrix.elements[5]) /
        (2 * camera.position.distanceTo(obj.position));
      return { x: v.z > 1 || v.z < -1 ? -1 : ((v.x + 1) * w) / 2, y: ((1 - v.y) * h) / 2, r };
    });
    placeLabels(labelsRef.current, positions, w, h, portrait, 1 - t, true);
  }, -50);
  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault fov={51} near={0.01} far={500} />
      <StarField />
    </>
  );
}
