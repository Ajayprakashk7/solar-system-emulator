import { useRef } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { radii, setGuides, updatePositions } from './CameraController';
import { useGestures } from './useGestures';
import {
  clamp,
  clearSight,
  damp,
  fitPan,
  flightFrame,
  nearSize,
  sampleFlight,
  shortestTurn,
  smooth,
} from '../lib/flight.mjs';
import { ringRadius } from '../lib/geometry.mjs';
import { placeLabels } from './placeLabels';

function createFlight() {
  return {
    aim: new Vector3(),
    origin: new Vector3(),
    projected: new Vector3(),
    sight: new Vector3(),
    startSizes: radii.slice(),
    basePitch: 0,
    startPitch: 0,
    startGuides: 1,
    positions: radii.map(() => ({ x: 0, y: 0, r: 0 })),
    heading: 0,
    pitch: 0,
    distance: 0,
    start: 0,
    progress: 1,
    zoom: 1,
    panX: 0,
    panY: 0,
    destination: null,
    transfer: false,
  };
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
  rotating,
  takeControl,
}) {
  const { currentJulianDateRef } = useSimulationClock();
  const cameraRef = useRef();
  const flightRef = useRef(null);
  useGestures(controlsRef, !target, takeControl);
  useFrame(({ size: { width: w, height: h } }, delta) => {
    const camera = cameraRef.current;
    const flight = (flightRef.current ??= createFlight());
    if (!camera || !w || !h) return;
    const objects = objectsRef.current;
    updatePositions(objects, currentJulianDateRef.current);
    const goal = objects[target?.id ?? 0].position;
    const portrait = h > w;
    const radius = target ? radii[target.id] * (target.rings ? ringRadius : 1) : 0;
    const frame = flightFrame(w, h, radius, target?.rings);
    const view = controlsRef.current;
    view.minZoom = frame.minZoom;
    view.maxZoom = frame.maxZoom;
    view.basePitch = frame.pitch;
    view.centerY = frame.center;
    view.zoom = clamp(view.zoom, frame.minZoom, frame.maxZoom);
    fitPan(view, flight, w, h, target ? frame.center : null);
    flight.zoom = clamp(flight.zoom, frame.minZoom, frame.maxZoom);
    const dt = Math.min(delta, 0.08);
    const ease = reduced ? 1 : damp(view.dragging ? 38 : 18, dt);
    if (!flight.distance) {
      worldRef.current.rotation.set(0, 0, 0);
      flight.basePitch = frame.pitch;
      flight.distance = frame.overview;
    }
    if (flight.destination !== target) {
      // Retarget from the current pose, including an interrupted previous flight.
      flight.start = flight.distance;
      flight.startPitch = flight.basePitch;
      flight.startGuides = guidesRef.current.visible ? (guidesRef.current.userData.fade ?? 1) : 0;
      flight.origin.copy(flight.aim);
      for (let i = 0; i < objects.length; i++) flight.startSizes[i] = objects[i].scale.x;
      flight.span = flight.origin.distanceTo(goal);
      flight.transfer = !!(
        flight.destination &&
        target &&
        (flight.progress === 1 || flight.start < flight.span * 2)
      );
      flight.destination = target;
      flight.zoom = 1;
      flight.progress = 0;
    }
    const duration = flight.transfer ? 1.65 : 1.35;
    flight.progress = reduced ? 1 : Math.min(1, flight.progress + dt / duration);
    const path = sampleFlight(
      flight.progress,
      flight.start || frame.distance,
      frame.distance,
      flight.span,
      flight.transfer,
    );
    flight.aim.lerpVectors(flight.origin, goal, path.aim);
    flight.zoom *= (view.zoom / flight.zoom) ** ease;
    flight.distance = path.distance / flight.zoom;
    if ((touring || rotating) && !reduced && !view.dragging) view.yaw += dt * 0.095;
    if (!reduced && !view.dragging && (view.spin || view.tilt)) {
      // Integrate the decaying release velocity analytically for all frame rates.
      const decay = damp(10, dt);
      view.yaw += (view.spin * decay) / 10;
      view.pitch += (view.tilt * decay) / 10;
      view.spin = Math.abs(view.spin) < 0.005 ? 0 : view.spin * (1 - decay);
      view.tilt = Math.abs(view.tilt) < 0.005 ? 0 : view.tilt * (1 - decay);
    }
    view.pitch = clamp(view.pitch, -1.48 - frame.pitch, 1.48 - frame.pitch);
    flight.heading += shortestTurn(view.yaw - flight.heading) * ease;
    flight.basePitch = MathUtils.lerp(
      flight.startPitch,
      frame.pitch,
      smooth(0, 0.85, flight.progress),
    );
    flight.pitch = MathUtils.lerp(flight.pitch, view.pitch, ease);
    const pitch = clamp(flight.basePitch + flight.pitch + path.arc, -1.48, 1.48);
    camera.position
      .setFromSphericalCoords(
        flight.distance,
        Math.PI / 2 - pitch,
        -(Math.PI + 0.21 + flight.heading),
      )
      .add(flight.aim);
    camera.lookAt(flight.aim);
    flight.panX = MathUtils.lerp(flight.panX, view.panX, ease);
    flight.panY = MathUtils.lerp(flight.panY, view.panY, ease);
    const offsetX = -Math.round(flight.panX * 10) / 10;
    const offsetY = h * (0.5 - frame.center) - Math.round(flight.panY * 10) / 10;
    const prior = camera.view;
    if (
      !prior ||
      prior.width !== w ||
      prior.height !== h ||
      prior.offsetX !== offsetX ||
      prior.offsetY !== offsetY
    )
      camera.setViewOffset(w, h, offsetX, offsetY, w, h);
    camera.updateMatrixWorld();
    const guideFade = target ? 1 - smooth(0.08, 0.52, flight.progress) : 1;
    setGuides(
      guidesRef.current,
      target
        ? flight.startGuides * guideFade
        : MathUtils.lerp(flight.startGuides, 1, smooth(0.46, 0.95, flight.progress)),
    );

    const showNames = !target && labelsRef.current.some(Boolean);
    const sight = flight.sight.subVectors(goal, camera.position);
    const range = sight.length();
    sight.normalize();
    const focus = smooth(0, 0.36, flight.progress);
    const focalLength = (h * camera.projectionMatrix.elements[5]) / 2;
    // The overview exaggerates every planet. Ease out that magnification on
    // approach so nearby orbits never put a second giant disk behind the subject.
    const depart = MathUtils.smoothstep(flight.progress, 0, flight.transfer ? 0.48 : 0.84);
    const arrive = MathUtils.smoothstep(flight.progress, flight.transfer ? 0.48 : 0.08, 0.92);
    for (let id = 0; id < objects.length; id++) {
      const obj = objects[id];
      const size = MathUtils.lerp(flight.startSizes[id], radii[id], depart);
      const apparent =
        target && id !== target.id ? MathUtils.lerp(size, radii[id] * 0.08, arrive) : size;
      const v = flight.projected.copy(obj.position).applyMatrix4(camera.matrixWorldInverse);
      const depth = -v.z;
      const extent = id === 6 ? ringRadius : 1;
      // Relax the guard as the selected body arrives, and start departing
      // smoothly even if the user had zoomed all the way in.
      const near = id === 6 ? ringRadius * 1.04 : 1.34;
      const margin =
        target?.id === id
          ? MathUtils.lerp(3.6 * extent, near, arrive)
          : MathUtils.lerp(near, 3.6 * extent, focus);
      let safe = nearSize(apparent, depth, margin);
      if (target && id !== target.id && safe > 0) {
        const delta = v.subVectors(obj.position, camera.position);
        const along = delta.dot(sight);
        const across = delta.addScaledVector(sight, -along).length();
        safe = clearSight(safe, along, across, range, radius, extent, focus);
      }
      obj.visible = safe > 0.00001;
      obj.scale.setScalar(Math.max(0.00001, safe));
      if (!showNames) continue;
      const pos = flight.positions[id];
      const scale = focalLength / depth;
      pos.x = depth > 0 && obj.visible ? w / 2 - offsetX + v.x * scale : -1;
      pos.y = h / 2 - offsetY - v.y * scale;
      pos.r = depth > 0 ? safe * scale * extent : 0;
    }
    if (showNames)
      placeLabels(labelsRef.current, flight.positions, w, h, portrait, 1 - flight.progress, true);
  }, -50);
  return <PerspectiveCamera ref={cameraRef} makeDefault fov={51} near={0.01} far={500} />;
}
