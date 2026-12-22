import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, ChevronDown, Orbit, RotateCcw, X } from 'lucide-react';
import {
  LUNAR_KM,
  diameterRange,
  encounterDays,
  kilometres,
  shortDistance,
  upcomingEncounters,
  utcDay,
} from '../lib/encounters.mjs';

const formatUTC = (options) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' });
const week = formatUTC({ month: 'short', day: 'numeric', year: 'numeric' });
const weekday = formatUTC({ weekday: 'short' });
const fullDay = formatUTC({ dateStyle: 'full' });
const date = formatUTC({ month: 'short', day: 'numeric' });
const time = formatUTC({ hour: '2-digit', minute: '2-digit' });
const lunar = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });

function Encounter({ event }) {
  const when = new Date(event.approachTime);
  const name = event.name.replace(/^\(([^()]+)\)$/, '$1');
  const speed = event.speedKmS.toFixed(2) + ' km/s';
  return (
    <li>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'nearest' });
        }}
      >
        <summary>
          <span aria-hidden="true" className="asteroid-icon" />
          <span className="encounter-name">
            {name}
            <time dateTime={event.approachTime}>
              {date.format(when)} · {time.format(when)} UTC
            </time>
          </span>
          <span className="encounter-metric">
            {shortDistance(event.distanceKm)}
            <span>From Earth</span>
          </span>
          <span className="encounter-metric encounter-speed">
            {speed}
            <span>Relative speed</span>
          </span>
          <ChevronDown aria-hidden="true" />
        </summary>
        <div className="encounter-info">
          <dl>
            <div>
              <dt>Closest approach</dt>
              <dd>{kilometres(event.distanceKm)}</dd>
            </div>
            <div className="detail-speed">
              <dt>Relative speed</dt>
              <dd>{speed}</dd>
            </div>
            {event.diameterM && (
              <div>
                <dt>Estimated diameter</dt>
                <dd>{diameterRange(event.diameterM)}</dd>
              </div>
            )}
          </dl>
          <p>
            About {lunar.format(event.distanceKm / LUNAR_KM)} times the average distance from Earth to
            the Moon.
          </p>
          <a href={event.url} target="_blank" rel="noreferrer">
            View {name} at JPL <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </details>
    </li>
  );
}

function Schedule({ data, now }) {
  const [day, setDay] = useState(null);
  const [nearest, setNearest] = useState(false);
  const days = encounterDays(data.startDate);
  const items = upcomingEncounters(data.encounters, now, day, nearest);
  const total = items.length;
  const suffix = total === 1 ? 'flyby' : 'flybys';
  return (
    <>
      <div className="encounter-week" role="group" aria-label="Filter by UTC date">
        <button aria-label="All dates" aria-pressed={!day} onClick={() => setDay(null)}>
          All
        </button>
        {days.map((value) => {
          const d = new Date(value);
          return (
            <button
              key={value}
              aria-label={fullDay.format(d) + ' UTC'}
              aria-pressed={value === day}
              onClick={() => setDay(value)}
            >
              <span>{weekday.format(d)}</span>
              {d.getUTCDate()}
            </button>
          );
        })}
      </div>
      <div className="encounter-options">
        <p aria-live="polite">
          {total} {day ? suffix : 'upcoming'}
        </p>
        <div role="group" aria-label="Sort flybys">
          <button aria-pressed={!nearest} onClick={() => setNearest(false)}>
            {!nearest && <ArrowDown aria-hidden="true" />}Soonest
          </button>
          <button aria-pressed={nearest} onClick={() => setNearest(true)}>
            {nearest && <ArrowDown aria-hidden="true" />}Nearest
          </button>
        </div>
      </div>
      {total ? (
        <ul
          className="encounter-list"
          key={(day || 'all') + nearest}
          aria-label="Upcoming Earth flybys"
        >
          {items.map((event) => (
            <Encounter key={event.id + '-' + event.approachTime} event={event} />
          ))}
        </ul>
      ) : (
        <div className="encounter-state" role="status">
          <Orbit aria-hidden="true" />
          <p>No upcoming flybys {day ? 'on this UTC date' : 'in these seven days'}.</p>
          {day && <button onClick={() => setDay(null)}>See all dates</button>}
        </div>
      )}
    </>
  );
}

export default function Encounters({ onClose }) {
  const ref = useRef();
  const [request, refresh] = useState(0);
  const [result, setResult] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const today = utcDay(now);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      dialog.close();
    };
  }, []);
  useEffect(() => {
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 16000);
    let mounted = true;
    async function load() {
      try {
        const response = await fetch('/api/nasa/neo?view=encounters', { signal: abort.signal });
        if (!response.ok) throw Error('NASA feed unavailable');
        const body = await response.json();
        if (
          !Array.isArray(body.encounters) ||
          !Number.isFinite(Date.parse(body.startDate)) ||
          Date.parse(body.endDate) - Date.parse(body.startDate) !== 6 * 86400000
        )
          throw Error('Invalid NASA response');
        if (mounted) setResult({ day: today, data: body });
      } catch {
        if (mounted) setResult({ day: today, error: true });
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
    return () => {
      mounted = false;
      abort.abort();
      clearTimeout(timeout);
    };
  }, [request, today]);
  function dismiss() {
    // Close while the dialog is still attached so the invoking button can
    // regain focus before React removes the modal from the document.
    ref.current.close();
    onClose();
  }
  const current = result?.day === today ? result : null;
  const data = current?.data;
  return (
    <dialog
      ref={ref}
      className="encounters"
      aria-labelledby="encounter-title"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
    >
      <section>
        <header>
          <svg className="encounter-arc" aria-hidden="true" viewBox="0 0 360 160" fill="none">
            <path
              d="M13 160 Q104 -15 372 10"
              stroke="currentColor"
              opacity=".85"
              strokeDasharray="4 6"
            />
            <circle
              cx="126"
              cy="49"
              r="3.3"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="8"
              strokeOpacity=".24"
            />
          </svg>
          <button onClick={dismiss} aria-label="Close Earth flybys">
            <X />
          </button>
          <small>NASA · Near-Earth objects</small>
          <h2 id="encounter-title">Earth flybys</h2>
          <p>
            {data
              ? week.formatRange(new Date(data.startDate), new Date(data.endDate))
              : 'Next seven days'}{' '}
            · UTC
          </p>
        </header>
        {!current ? (
          <div className="encounter-state" role="status">
            <Orbit className="encounter-loading" aria-hidden="true" />
            <p>Checking NASA’s catalogue…</p>
          </div>
        ) : current.error ? (
          <div className="encounter-state" role="status">
            <Orbit aria-hidden="true" />
            <p>NASA’s feed is unavailable.</p>
            <button
              onClick={() => {
                setResult(null);
                refresh((n) => n + 1);
              }}
            >
              <RotateCcw aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : (
          <Schedule data={data} now={now} />
        )}
        <div className="encounter-source">
          <p>Predictions follow UTC, independent of the simulation.</p>
          <a href="https://cneos.jpl.nasa.gov/ca/" target="_blank" rel="noreferrer">
            NASA / JPL <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </section>
    </dialog>
  );
}
