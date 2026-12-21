import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Orbit, Play, Square, X } from 'lucide-react';
import bodies from '../lib/planetsData';
import thumbnails from '../lib/overview.json';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { getOrbitalSnapshot, MS_PER_DAY } from '../lib/orbitalMechanics';

const utc = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

export default function FlightDeck({ target, fly, step, overview, touring, toggleTour }) {
  const chooser = useRef(null);
  const title = target?.name ?? 'Solar System';
  const { initialJulianDate, currentJulianDateRef } = useSimulationClock();
  const [day, setDay] = useState(initialJulianDate);
  useEffect(() => {
    const update = () => setDay(currentJulianDateRef.current);
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [currentJulianDateRef]);
  const orbit = target && getOrbitalSnapshot(target.name, day);
  return (
    <section className="flight-deck" aria-label="Immersive navigation">
      <div className="telemetry">
        <small>Simulation · {utc.format(new Date((day - 2440587.5) * MS_PER_DAY))} UTC</small>
        <h1 aria-live="polite" aria-label={title}>
          <button
            aria-label="Choose destination"
            aria-haspopup="dialog"
            title="Choose destination"
            onClick={() => {
              if (touring) toggleTour();
              chooser.current.showModal();
            }}
          >
            {title}
            <ChevronDown />
          </button>
        </h1>
        <p>
          {orbit ? (
            <>
              {orbit.heliocentricDistanceAu.toFixed(3)} AU from Sun ·{' '}
              {orbit.orbitalSpeedKmS.toFixed(1)} km/s
            </>
          ) : target ? (
            'Our star · G-type main sequence'
          ) : (
            'Choose a world or take a guided tour'
          )}
        </p>
        <span>
          {target
            ? 'Approximate · Sizes and spacing compressed'
            : 'Drag to orbit · Pinch or scroll to zoom'}
        </span>
      </div>
      <dialog
        className="destinations"
        ref={chooser}
        aria-labelledby="destination-title"
        onClick={(e) => {
          if (e.target === chooser.current) chooser.current.close();
        }}
      >
        <div>
          <header>
            <h2 id="destination-title">Fly to</h2>
            <button aria-label="Close destinations" onClick={() => chooser.current.close()}>
              <X />
            </button>
          </header>
          <nav aria-label="Destinations">
            {bodies.map((b) => (
              <button
                key={b.id}
                aria-pressed={b === target}
                onClick={() => {
                  chooser.current.close();
                  fly(b);
                }}
              >
                <span className="thumb" data-body={b.name}>
                  <span style={{ backgroundImage: 'url(' + thumbnails[b.texturePath] + ')' }} />
                </span>
                {b.name}
              </button>
            ))}
          </nav>
        </div>
      </dialog>
      <div className="flight-actions">
        <button aria-label="Previous world" onClick={() => step(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Flight overview" onClick={overview}>
          <Orbit />
          System
        </button>
        <button aria-pressed={touring} onClick={toggleTour}>
          {touring ? <Square /> : <Play />}
          {touring ? 'Stop tour' : 'Take tour'}
        </button>
        <button aria-label="Next world" onClick={() => step(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
