import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';

const utc = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});
const km = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export default function Encounters({ onClose }) {
  const ref = useRef();
  const [request, refresh] = useState(0);
  const [data, setData] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      clearInterval(timer);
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
        if (!Array.isArray(body.encounters)) throw Error('Invalid NASA response');
        if (mounted) setData(body);
      } catch {
        if (mounted) setData({ error: true });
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
  }, [request]);
  const upcoming = data?.encounters?.filter((e) => Date.parse(e.approachTime) >= now);
  return (
    <dialog
      ref={ref}
      className="encounters"
      aria-labelledby="encounter-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <section>
        <header>
          <button onClick={onClose} aria-label="Close Earth flybys">
            <X />
          </button>
          <small>NASA · Near-Earth objects</small>
          <h2 id="encounter-title">Earth flybys</h2>
          <p>
            Predicted asteroid approaches over seven UTC dates starting today, independent of your
            simulation date.
          </p>
        </header>
        {!data ? (
          <p role="status">Checking NASA’s catalogue…</p>
        ) : data.error ? (
          <p role="status">
            NASA’s feed is unavailable.{' '}
            <button
              onClick={() => {
                setData(null);
                refresh((n) => n + 1);
              }}
            >
              Try again
            </button>
          </p>
        ) : (
          <>
            <p>
              Through {data.endDate} UTC · {upcoming.length} approaches
            </p>
            <ul>
              {upcoming.map((e) => (
                <li key={e.id + '-' + e.approachTime}>
                  <a href={e.url} target="_blank" rel="noreferrer">
                    {e.name}
                    <ArrowUpRight />
                  </a>
                  <time dateTime={e.approachTime}>{utc.format(new Date(e.approachTime))} UTC</time>
                  <p>
                    {km.format(e.distanceKm)} km from Earth · {e.speedKmS.toFixed(2)} km/s relative
                    speed
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
        <a href="https://cneos.jpl.nasa.gov/ca/" target="_blank" rel="noreferrer">
          NASA / JPL close approaches <ArrowUpRight />
        </a>
      </section>
    </dialog>
  );
}
