import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import bodies from '../lib/planetsData';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { setVisualPlanetPosition } from '../lib/orbitalMechanics';
import { ringRadius, framePlanet } from '../lib/geometry.mjs';
import { placeLabels } from './placeLabels';

export const distances = [0, 2.2, 3.65, 5, 6.6, 9.5, 12.3, 14.9, 17.6];
export const radii = [0.99, 0.22, 0.32, 0.335, 0.25, 0.78, 0.55, 0.44, 0.43];
const clamp = MathUtils.clamp;
const zero = new Vector3();
const scratch = new Vector3();

export const defaultView = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0, overhead: 0 };

export function resetView(controls) {
  Object.assign(controls.current, defaultView);
}

export function zoomBy(controls, factor) {
  controls.current.zoom = clamp(controls.current.zoom * factor, 0.37, 4.5);
}

export function useGestures(controls, system) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const pointers = new Map();
    function pinch() {
      const [a, b] = pointers.values();
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      };
    }
    // Pan in screen coordinates, keeping the world point under the fingers or cursor.
    function transform(factor, point, dx = 0, dy = 0) {
      const view = controls.current;
      const previous = view.zoom;
      zoomBy(controls, factor);
      if (!system) return;
      const ratio = view.zoom / previous;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const x = point.x - w / 2;
      const y = point.y - h * (w <= 1024 && h >= w ? 0.445 : 0.42);
      const limit = Math.min(w / 2, h * 0.55) * view.zoom;
      view.panX = clamp(x + (view.panX - x) * ratio + dx, -limit, limit);
      view.panY = clamp(y + (view.panY - y) * ratio + dy, -limit, limit);
    }
    function start(e) {
      pointers.set(e.pointerId, e);
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const before = pointers.size === 2 && pinch();
      pointers.set(e.pointerId, e);
      if (before && before.distance) {
        const after = pinch();
        transform(after.distance / before.distance, before, after.x - before.x, after.y - before.y);
      } else if (pointers.size === 1) {
        const dx = e.clientX - old.clientX,
          dy = e.clientY - old.clientY;
        if (system && e.shiftKey) transform(1, e, dx, dy);
        else {
          const view = controls.current;
          view.yaw += dx * 0.008;
          view.pitch = clamp(view.pitch + dy * 0.006, -1.54, 1.24);
        }
      }
    }
    function end(e) {
      pointers.delete(e.pointerId);
    }
    function wheel(e) {
      e.preventDefault();
      transform(Math.exp(-e.deltaY * 0.0015), e);
    }
    const events = {
      pointerdown: start,
      pointermove: move,
      pointerup: end,
      pointercancel: end,
      lostpointercapture: end,
      wheel,
    };
    for (const [name, fn] of Object.entries(events))
      canvas.addEventListener(name, fn, { passive: false });
    return () => {
      for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn);
    };
  }, [canvas, controls, system]);
}

export function updatePositions(objects, day, focus = null) {
  for (const b of bodies) {
    const group = objects[b.id];
    if (!group) continue;
    group.visible = focus == null || b.id === focus;
    group.position.fromArray(
      setVisualPlanetPosition(b.name, day, distances[b.id], group.userData.coords),
    );
  }
}

export default function CameraController({
  worldRef,
  objectsRef,
  guidesRef,
  labelsRef,
  controls: controlsRef,
  body,
  details,
  reduced,
  rotating,
}) {
  const { currentJulianDateRef } = useSimulationClock();
  const tracking = useRef({
    id: body?.id,
    previous: null,
    phase: 1,
    ...defaultView,
    detail: Number(details),
  });
  useGestures(controlsRef, !body);

  useFrame(({ camera, size: { width: w, height: h } }, dt) => {
    const state = tracking.current;
    const target = body?.id;
    if (target !== state.id) {
      state.previous = state.id;
      state.id = target;
      state.phase = 0;
    }
    const switching = state.previous != null && target != null;
    state.phase = reduced
      ? 1
      : Math.min(1, state.phase + Math.min(dt, 0.07) / (switching ? 1.14 : 0.84));
    const outgoing = switching ? state.phase < 0.5 : target == null;
    const id = outgoing ? state.previous : target;
    const t = switching ? Math.abs(state.phase * 2 - 1) : outgoing ? 1 - state.phase : state.phase;
    const close = id == null ? 0 : t * t * (3 - 2 * t);
    const ease = reduced ? 1 : 1 - Math.exp(-15 * dt);
    if (rotating && !body) controlsRef.current.yaw += 0.12 * Math.min(dt, 0.07);
    for (const key of Object.keys(defaultView))
      state[key] += (controlsRef.current[key] - state[key]) * ease;
    state.detail += (Number(details) - state.detail) * ease;

    const mobile = w <= 1024 && h >= w;

    const basePitch = mobile ? 1.04 : 0.53;
    const mapPitch = MathUtils.lerp(basePitch, Math.PI / 2, state.overhead);
    const pitch = MathUtils.lerp(mapPitch, 0.19, close) + state.pitch;
    const mapZoom = Math.min(
      w / 39,
      h / 31,
      (h * (mobile ? 0.29 : 0.3)) / (18.5 * Math.abs(Math.sin(mapPitch + state.pitch)) + 1),
    );
    const { size, center } = framePlanet(
      w,
      h,
      mobile,
      bodies[id]?.rings,
      navigator.maxTouchPoints > 0,
    );
    const focusZoom = (size / (2 * radii[id ?? 0])) * (1 - state.detail * (mobile ? 0.28 : 0.33));
    const zoom = mapZoom * Math.pow(focusZoom / mapZoom, close) * state.zoom;
    worldRef.current.rotation.set(pitch, state.yaw, id === 6 ? -0.155 * close : 0, 'ZXY');
    worldRef.current.updateMatrix();
    guidesRef.current.visible = close < 0.38;
    updatePositions(objectsRef.current, currentJulianDateRef.current, close < 0.4 ? null : id);
    // Pan early while the field is wide, then lock to the moving planet.
    const anchor = objectsRef.current[id]?.position ?? zero;
    scratch
      .copy(anchor)
      .applyMatrix4(worldRef.current.matrix)
      .multiplyScalar(1 - Math.pow(1 - close, 5));
    const x = mobile ? 0 : w * (0.19 + 0.02 * state.detail) * close;
    const y = mobile ? MathUtils.lerp(h * 0.055, h / 2 - center, close) : h * (0.08 + close * 0.02);
    camera.position.set(
      scratch.x - (x + state.panX) / zoom,
      scratch.y - (y - state.panY) / zoom,
      100,
    );
    camera.zoom = zoom;
    camera.updateProjectionMatrix();

    if (body || !labelsRef.current.some(Boolean)) return;
    const positions = bodies.map((b) => {
      scratch.copy(objectsRef.current[b.id].position).applyMatrix4(worldRef.current.matrix);
      return {
        x: (scratch.x - camera.position.x) * zoom + w / 2,
        y: h / 2 - (scratch.y - camera.position.y) * zoom,
        r: radii[b.id] * zoom * (b.rings ? ringRadius : 1),
      };
    });
    placeLabels(labelsRef.current, positions, w, h, mobile, close);
  }, -50);
  return null;
}
