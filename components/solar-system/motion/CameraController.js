import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import bodies from '../lib/planetsData';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { setVisualPlanetPosition } from '../lib/orbitalMechanics';

export const distances = [0, 2.2, 3.65, 5, 6.6, 9.5, 12.3, 14.9, 17.6];
export const radii = [0.99, 0.22, 0.32, 0.335, 0.25, 0.78, 0.55, 0.44, 0.43];
const clamp = MathUtils.clamp;
const zero = new Vector3();
const scratch = new Vector3();

export function resetView(controls) {
  Object.assign(controls.current, { yaw: 0, pitch: 0, zoom: 1 });
}

export function zoomBy(controls, factor) {
  controls.current.zoom = clamp(controls.current.zoom * factor, 0.37, 4.5);
}

function useGestures(controls) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const pointers = new Map();
    const gap = () => {
      const [a, b] = pointers.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    function start(e) {
      pointers.set(e.pointerId, e);
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const before = pointers.size === 2 && gap();
      pointers.set(e.pointerId, e);
      if (before) zoomBy(controls, gap() / before);
      else {
        controls.current.yaw += (e.clientX - old.clientX) * 0.008;
        controls.current.pitch = clamp(
          controls.current.pitch + (e.clientY - old.clientY) * 0.006,
          -1.54,
          1.24,
        );
      }
    }
    function end(e) {
      pointers.delete(e.pointerId);
    }
    function wheel(e) {
      e.preventDefault();
      zoomBy(controls, Math.exp(-e.deltaY * 0.0015));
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
  }, [canvas, controls]);
}

export default function CameraController({
  worldRef,
  objectsRef,
  guidesRef,
  labelsRef,
  controls,
  body,
  details,
  reduced,
}) {
  const { currentJulianDateRef } = useSimulationClock();
  const tracking = useRef({
    id: body?.id,
    previous: null,
    phase: 1,
    zoom: 1,
    yaw: 0,
    pitch: 0,
    detail: Number(details),
  });
  useGestures(controls);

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
    for (const key of ['yaw', 'pitch', 'zoom'])
      state[key] += (controls.current[key] - state[key]) * ease;
    state.detail += (Number(details) - state.detail) * ease;

    const mobile = w < 1025 && h > w;
    const mapZoom = Math.min(w / 39, h / 31);
    const size = mobile ? Math.min(w * 0.66, h * 0.325) : Math.min(h * 0.665, w * 0.42);
    const focusZoom = (size / (2 * radii[id ?? 0])) * (1 - state.detail * (mobile ? 0.28 : 0.33));
    const zoom = mapZoom * Math.pow(focusZoom / mapZoom, close) * state.zoom;
    const pitch = (mobile ? 1.04 : 0.53) * (1 - close) + 0.19 * close + state.pitch;
    worldRef.current.rotation.set(pitch, state.yaw, id === 6 ? -0.155 * close : 0, 'ZXY');
    worldRef.current.updateMatrix();
    guidesRef.current.visible = close < 0.38;
    for (const b of bodies) {
      const group = objectsRef.current[b.id];
      if (!group) continue;
      group.visible = close < 0.4 || b.id === id;
      group.position.fromArray(
        setVisualPlanetPosition(
          b.name,
          currentJulianDateRef.current,
          distances[b.id],
          group.userData.coords,
        ),
      );
    }
    // Pan early while the field is wide, then lock to the moving planet.
    const anchor = objectsRef.current[id]?.position ?? zero;
    scratch
      .copy(anchor)
      .applyMatrix4(worldRef.current.matrix)
      .multiplyScalar(1 - Math.pow(1 - close, 5));
    const x = mobile ? 0 : w * (0.19 + 0.02 * state.detail) * close;
    const y = mobile
      ? h * (0.055 + close * (0.22 + 0.015 * state.detail))
      : h * (0.08 + close * 0.02);
    camera.position.set(scratch.x - x / zoom, scratch.y - y / zoom, 100);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();

    const occupied = [];
    const sunX = w / 2 - camera.position.x * zoom;
    const sunY = h / 2 + camera.position.y * zoom;
    for (const b of bodies) {
      const label = labelsRef.current[b.id];
      if (!label) continue;
      scratch.copy(objectsRef.current[b.id].position).applyMatrix4(worldRef.current.matrix);
      const lx = (scratch.x - camera.position.x) * zoom + w / 2;
      let ly = h / 2 - (scratch.y - camera.position.y) * zoom + radii[b.id] * zoom + 6;
      if (b.id && Math.abs(lx - sunX) < zoom + 36 && Math.abs(ly - sunY) < zoom + 22) {
        ly = Math.min(ly - 2 * radii[b.id] * zoom - 42, sunY - zoom - 32);
      }
      for (const [px, py] of occupied) {
        if (Math.abs(px - lx) < 68 && Math.abs(py - ly) < 22) ly = py + 23;
      }
      occupied.push([lx, ly]);
      label.style.visibility =
        close < 0.08 && ly < h * 0.78 && ly > 55 && lx > 20 && lx < w - 20 ? 'visible' : 'hidden';
      label.style.transform = 'translate3d(' + lx + 'px,' + ly + 'px,0) translateX(-50%)';
    }
  }, -50);
  return null;
}
