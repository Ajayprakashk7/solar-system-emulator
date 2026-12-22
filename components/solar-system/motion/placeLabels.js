// Search outward from the planet only when the four closest positions are occupied.
const offsets = [];
for (let dx = -80; dx <= 80; dx += 10) {
  for (let dy = -70; dy <= 70; dy += 10) {
    if (Math.hypot(dx, dy) <= 80) offsets.push([dx, dy]);
  }
}
offsets.sort(([x, y], [u, v]) => x * x + y * y - u * u - v * v);

const metrics = new WeakMap();
let observer;
export function labelBounds(label) {
  const state = metrics.get(label);
  return state?.visible ? { x: state.x, y: state.y, half: state.half, height: 12 } : null;
}
function measure(label) {
  if (!label) return null;
  let state = metrics.get(label);
  if (state) return state;
  state = { half: label.offsetWidth / 2, x: Infinity, y: Infinity };
  metrics.set(label, state);
  observer ??= new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      const state = metrics.get(target);
      if (!target.isConnected) observer.unobserve(target);
      else if (state) state.half = (borderBoxSize?.[0]?.inlineSize || target.offsetWidth) / 2;
    }
  });
  observer.observe(label);
  return state;
}

function positionName(label, state, x, y, r, half, cx, cy) {
  // Skip subpixel churn on a stationary map. Keep the previous valid label
  // offset during a drag instead of flipping over a planet at every crossing.
  if (
    Math.abs(cx - state.x) < 0.24 &&
    Math.abs(cy - state.y) < 0.24 &&
    Math.abs(state.ax - x) < 0.24 &&
    Math.abs(state.ay - y) < 0.24 &&
    Math.abs(state.r - r) < 0.24 &&
    state.half === state.width
  )
    return;
  Object.assign(state, { x: cx, y: cy, ax: x, ay: y, r, width: half });
  const dx = x - cx,
    dy = y - cy;
  const edge = Math.min(half / Math.abs(dx), 12 / Math.abs(dy));
  const line = Math.hypot(dx, dy) * (1 - edge) - r - 2;
  label.style.transform = 'translate3d(' + (cx - half) + 'px,' + (cy - 12) + 'px,0)';
  label.style.setProperty('--length', (line < 6 ? 0 : line) + 'px');
  if (line >= 6) {
    label.style.setProperty('--angle', Math.atan2(dy, dx) + 'rad');
    label.style.setProperty('--start', Math.hypot(dx, dy) * edge + 'px');
  }
}

// Place the harder-to-fit inner names first. Read layout before updating any styles.
export function placeLabels(labels, positions, w, h, mobile, close, flight = false) {
  const sizes = labels.map(measure);
  const top = flight
    ? mobile
      ? 121
      : 55
    : mobile
      ? w <= 600 && h >= 780
        ? 178
        : h <= 700
          ? 123
          : 149
      : Math.max(54, h * 0.105);
  const bottom = flight
    ? h - (mobile ? 172 : 104)
    : mobile
      ? h - (h <= 700 ? 170 : 213)
      : Math.min(h * 0.746, h - 0.12 * h - 67);
  const occupied = [];
  labels.forEach((label, i) => {
    if (!label) return;
    const { x, y, r } = positions[i];
    const state = sizes[i];
    const half = state.half;
    function tryOffset([dx, dy]) {
      const cx = Math.min(w - half - 6, Math.max(half + 6, x + dx));
      const cy = y + dy;
      if (cy - 12 < top || cy + 12 > bottom) return false;
      if (
        !flight &&
        !mobile &&
        cx - half < 0.026 * w + 135 &&
        cy < (h <= 540 ? 53 : Math.max(80, h * 0.12)) + (h <= 540 ? 160 : 210)
      )
        return false;
      if (!flight && !mobile && cx + half > 0.974 * w - 54 && cy > h * 0.62 - 155) return false;
      if (occupied.some((p) => Math.abs(cx - p.x) < half + p.half + 3 && Math.abs(cy - p.y) < 27))
        return false;
      if (positions.some((p) => Math.abs(cx - p.x) < half + p.r + 2 && Math.abs(cy - p.y) < 14 + p.r))
        return false;
      occupied.push({ x: cx, y: cy, half });
      positionName(label, state, x, y, r, half, cx, cy);
      return true;
    }
    const onscreen = close < 0.08 && x >= 0 && x <= w && y >= top && y <= bottom;
    const placed =
      onscreen &&
      ((flight && state.visible && tryOffset([state.x - state.ax, state.y - state.ay])) ||
        tryOffset([0, r + 16]) ||
        tryOffset([0, -r - 16]) ||
        tryOffset([half + r + 5, 0]) ||
        tryOffset([-half - r - 5, 0]) ||
        offsets.some(tryOffset));
    if (state.visible !== placed) {
      label.style.visibility = placed ? 'visible' : 'hidden';
      state.visible = placed;
    }
  });
}
