import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { clamp } from '../lib/flight.mjs';

export const defaultView = { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0, overhead: 0 };

export function resetView(controls) {
  Object.assign(controls.current, defaultView, { spin: 0, tilt: 0 });
}

export function zoomBy(controls, factor) {
  const view = controls.current;
  view.zoom = clamp(view.zoom * factor, view.minZoom ?? 0.37, view.maxZoom ?? 4.5);
}

// Listen on the common parent so a drag can start on a floating name too.
// Capture each pointer on its original element so a stationary tap still clicks it.
export function useGestures(controls, map, takeControl) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const root = canvas.closest('.explorer');
    const view = controls.current;
    const flight = !!takeControl;
    const pointers = new Map();
    let dragged = false;
    let lastMove = 0;
    let firstX, firstY;
    const surface = (e) => e.target === canvas || e.target.classList.contains('marker');
    function pinch() {
      const [a, b] = pointers.values();
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      };
    }
    function transform(factor, point, dx = 0, dy = 0) {
      const previous = view.zoom;
      zoomBy(controls, factor);
      if (!map && !flight) return;
      const ratio = view.zoom / previous;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const centerY = flight ? (view.centerY ?? 0.42) : w <= 1024 && h >= w ? 0.445 : 0.42;
      const x = point.x - w / 2;
      const y = point.y - h * centerY;
      const limit = Math.min(w / 2, h * 0.55) * view.zoom;
      // Mouse-wheel zoom on a tracked planet stays centred. Two-finger pan
      // still works, including while zooming into the planet's surface.
      const pivot = !flight || map || pointers.size === 2;
      const maxX = flight && !map ? w * 0.38 : limit;
      const maxY = flight && !map ? h * 0.34 : limit;
      view.panX = clamp(view.panX * ratio + (pivot ? x * (1 - ratio) : 0) + dx, -maxX, maxX);
      view.panY = clamp(view.panY * ratio + (pivot ? y * (1 - ratio) : 0) + dy, -maxY, maxY);
    }
    function start(e) {
      if (!surface(e) || e.button !== 0 || pointers.size >= 2) return;
      if (!pointers.size) {
        dragged = false;
        firstX = e.clientX;
        firstY = e.clientY;
      } else dragged = true;
      view.spin = view.tilt = 0;
      view.dragging = true;
      lastMove = e.timeStamp;
      pointers.set(e.pointerId, e);
      e.target.setPointerCapture(e.pointerId);
      takeControl?.();
    }
    function move(e) {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const before = pointers.size === 2 && pinch();
      if (!dragged && Math.hypot(e.clientX - firstX, e.clientY - firstY) < 3) return;
      dragged = true;
      pointers.set(e.pointerId, e);
      if (before) {
        const after = pinch();
        if (before.distance && after.distance)
          transform(after.distance / before.distance, before, after.x - before.x, after.y - before.y);
      } else {
        const dx = e.clientX - old.clientX,
          dy = e.clientY - old.clientY;
        if ((map || flight) && e.shiftKey) transform(1, e, dx, dy);
        else {
          const x = dx * 0.008,
            y = dy * 0.006;
          view.yaw += x;
          const base = view.basePitch ?? 0;
          view.pitch = flight
            ? clamp(view.pitch + y, -1.48 - base, 1.48 - base)
            : clamp(view.pitch + y, -1.54, 1.24);
          if (flight) {
            const elapsed = Math.max(5, e.timeStamp - old.timeStamp);
            const weight = 1 - Math.exp(-elapsed / 30);
            view.spin += (clamp((x * 1000) / elapsed, -4, 4) - view.spin) * weight;
            view.tilt += (clamp((y * 1000) / elapsed, -2, 2) - view.tilt) * weight;
          }
        }
      }
      lastMove = e.timeStamp;
    }
    function end(e) {
      if (!pointers.delete(e.pointerId)) return;
      view.dragging = pointers.size > 0;
      if (e.type !== 'pointerup' || view.dragging || e.timeStamp - lastMove > 65)
        view.spin = view.tilt = 0;
    }
    function click(e) {
      if (!dragged || !e.detail || !surface(e)) return;
      e.preventDefault();
      e.stopPropagation();
    }
    function wheel(e) {
      if (!surface(e)) return;
      e.preventDefault();
      takeControl?.();
      const step = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      transform(Math.exp(-e.deltaY * step * (e.ctrlKey ? 0.009 : 0.0015)), e);
    }
    const events = {
      pointerdown: start,
      pointermove: move,
      pointerup: end,
      pointercancel: end,
      lostpointercapture: end,
      click,
      wheel,
    };
    for (const [name, fn] of Object.entries(events))
      root.addEventListener(name, fn, { capture: true, passive: false });
    return () => {
      for (const [name, fn] of Object.entries(events)) root.removeEventListener(name, fn, true);
      view.dragging = false;
      view.spin = view.tilt = 0;
      view.minZoom = view.maxZoom = undefined;
    };
  }, [canvas, controls, map, takeControl]);
}
