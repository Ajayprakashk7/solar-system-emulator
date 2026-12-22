const DAY = 86400000;
// NASA/JPL CNEOS definition, https://cneos.jpl.nasa.gov/glossary/LD.html
export const LUNAR_KM = 384400;

export const utcDay = (time) => new Date(time).toISOString().slice(0, 10);
export function encounterDays(start) {
  const date = Date.parse(start);
  return Array.from({ length: 7 }, (_, i) => utcDay(date + i * DAY));
}

export function upcomingEncounters(encounters, now, day, nearest) {
  const list = encounters.filter(
    (item) =>
      Date.parse(item.approachTime) >= now && (!day || item.approachTime.slice(0, 10) === day),
  );
  if (nearest) list.sort((a, b) => a.distanceKm - b.distanceKm);
  return list;
}

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export const kilometres = (value) => integer.format(value) + ' km';
export function shortDistance(km) {
  return km >= 1e6 ? (km / 1e6).toFixed(2) + 'M km' : kilometres(km);
}

const size = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });
export function diameterRange({ min, max }) {
  const unit = min >= 1000 ? 1000 : 1;
  const low = size.format(min / unit);
  const high = size.format(max / unit);
  return (low === high ? low : low + '–' + high) + (unit === 1 ? ' m' : ' km');
}
