// Outer edge of the ring mesh in units of Saturn’s equatorial radius.
export const ringRadius = 2.51;

// Reserve the header above the globe and the caption or detail sheet below it.
export function framePlanet(w, h, mobile, rings, touch) {
  const landscapePhone = !mobile && h <= 540;
  const top = 64;
  const center = Math.max(h * 0.225, (top + h * 0.405) / 2);
  let size = mobile
    ? Math.min(w * 0.66, 2 * (center - top), h * 0.325)
    : Math.min(h * (landscapePhone ? 0.51 : 0.665), w * 0.42);
  if (rings && (mobile || landscapePhone || touch)) {
    size = Math.min(size, (w * (mobile ? 0.94 : 0.49)) / ringRadius);
  }

  return { size, center };
}
