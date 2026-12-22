// Camera distances are in the compressed scene, never physical kilometres.
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const damp = (rate, dt) => -Math.expm1(-rate * dt);
export const shortestTurn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function flightFrame(width, height, radius, rings) {
  const aspect = width / height;
  // Include the near edge of Neptune's orbit even as the camera turns.
  const compact = height <= 540 && width >= height;
  const overview = Math.max(compact ? 43 : 36, Math.hypot(18, 41.5 / aspect));
  const distance = radius ? radius * Math.max(rings ? 3.4 : 4.45, 2.56 / aspect) : overview;
  return {
    overview,
    distance,
    pitch: radius ? 0.23 : aspect < 1 ? 0.63 : compact ? 0.4 : 0.48,
    center: aspect < 1 || compact ? 0.42 : 0.455,
    minZoom: radius ? 0.32 : 0.625,
    maxZoom: radius ? distance / (radius * (rings ? 1.08 : 1.42)) : Math.min(10, overview / 4),
  };
}

// Perceived magnification is inverse distance. Interpolate in log space and
// ease the final approach, keeping the destination in frame as the field narrows.
// When crossing the system, pull back enough to see both ends of the transfer.
export function sampleFlight(progress, start, end, span, transfer) {
  const t = progress * progress * (3 - 2 * progress);
  if (transfer) {
    const lift = 4 * t * (1 - t);
    const peak = Math.max(start, end, span * 1.45 + Math.max(start, end) * 0.4);
    return {
      distance: start * (end / start) ** t * (peak / Math.sqrt(start * end)) ** lift,
      aim: t * t * (3 - 2 * t),
      arc: 0.18 * lift,
    };
  }
  const approaching = start > end;
  const scale = approaching ? 1 - (1 - t) ** 1.6 : t ** 1.6;
  const distance = start * (end / start) ** scale;
  return {
    distance,
    aim: approaching ? 1 - (1 - t) * (distance / start) : t * (distance / end),
    arc: 0,
  };
}

export function smooth(from, to, value) {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

// The map enormously exaggerates radii. Limit their *apparent* size in
// camera space, without changing any orbital position. As a globe crosses
// the near plane its angular radius must also reach zero, even head-on.
export function nearSize(size, depth, margin) {
  const fraction = clamp((depth - 0.01) / (size * margin), 0, 1);
  return size * fraction * smooth(0, 1, fraction);
}

// Maximum radius outside the cone tangent to the target as seen from the
// eye. Along and across are distances parallel and perpendicular to the
// eye-target ray. Release the bound behind the target, where depth wins.
export function clearSight(size, along, across, distance, radius, extent, strength) {
  if (along <= 0 || along >= distance + radius || distance <= radius) return size;
  const sin = radius / distance;
  const allowed = Math.max(0, across * Math.sqrt(1 - sin * sin) - along * sin);
  const fade = strength * (1 - smooth(distance, distance + radius, along));
  return size - fade * Math.max(0, size - allowed / extent);
}

// Offsets are CSS pixels. A large portrait pan can put the entire subject
// below a landscape viewport. Recenter both the input and the damped camera
// on rotation, and keep tracked centres clear of the controls on resize.
export function fitPan(view, state, width, height, center) {
  const portrait = height > width;
  if (state.portrait !== undefined && state.portrait !== portrait) {
    state.panX = state.panY = view.panX = view.panY = 0;
  }
  state.portrait = portrait;
  if (center == null) return;
  const compact = !portrait && height <= 540;
  const top = portrait ? 126 : compact ? 50 : 75;
  const bottom = height - (portrait ? 192 : compact ? 96 : 150);
  const pad = Math.min(48, height * 0.1);
  const minY = Math.min(0, top + pad - height * center);
  const maxY = Math.max(0, bottom - pad - height * center);
  const maxX = Math.max(0, width / 2 - (portrait ? pad : 78));
  view.panX = clamp(view.panX, -maxX, maxX);
  view.panY = clamp(view.panY, minY, maxY);
  state.panX = clamp(state.panX, -maxX, maxX);
  state.panY = clamp(state.panY, minY, maxY);
}
