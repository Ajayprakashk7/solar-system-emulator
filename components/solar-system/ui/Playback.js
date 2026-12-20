import { useEffect, useState } from 'react';
import { CalendarDays, ChevronDown, FastForward, Pause, Play, Rewind } from 'lucide-react';
import { useSpeedControl } from '../contexts/SpeedControlContext';
import { useSimulationClock } from '../contexts/SimulationClockContext';
import { dateToJulianDate, MS_PER_DAY } from '../lib/orbitalMechanics';

export const rates = [
  [1 / 3600, 'Real time'],
  [1 / 12, '5 min/s'],
  [1, '1 h/s'],
  [6, '6 h/s'],
  [24, '1 d/s'],
  [168, '7 d/s'],
  [720, '30 d/s'],
];
const format = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const fromJulian = (day) => new Date((day - 2440587.5) * MS_PER_DAY);

export default function Playback({ menu, toggle }) {
  const { initialJulianDate, currentJulianDateRef: clockRef } = useSimulationClock();
  const { speedFactor, setSpeedFactor, restoreSpeedFactor } = useSpeedControl();
  const [date, setDate] = useState(() => fromJulian(initialJulianDate));
  const [input, setInput] = useState('');
  const paused = speedFactor === 0;
  useEffect(() => {
    const timer = setInterval(
      () => setDate(fromJulian(clockRef.current)),
      250,
    );
    return () => clearInterval(timer);
  }, [clockRef]);
  function seek(day) {
    clockRef.current = day;
    setDate(fromJulian(day));
    toggle(null);
  }
  return (
    <footer>
      <div className="date">
        <button
          onClick={() => {
            setInput(fromJulian(clockRef.current).toISOString().slice(0, 10));
            toggle('date');
          }}
          aria-label="Set simulation date"
          aria-expanded={menu === 'date'}
        >
          <CalendarDays />
          {format.format(date)}
          <small>{date.toISOString().slice(11, 16)} UTC</small>
        </button>
        {menu === 'date' && (
          <form
            className="popup"
            onSubmit={(e) => {
              e.preventDefault();
              seek(dateToJulianDate(new Date(input)));
            }}
          >
            <label>
              Simulation date (UTC)
              <input
                type="date"
                min="1000-01-01"
                max="3000-12-31"
                value={input}
                required
                onChange={(e) => setInput(e.target.value)}
              />
            </label>
            <div>
              <button type="button" onClick={() => seek(dateToJulianDate(new Date()))}>
                Today
              </button>
              <button>Go to date</button>
            </div>
          </form>
        )}
      </div>
      <div className="transport">
        <button
          aria-label="Back one day"
          title="Back one day"
          onClick={() => seek(clockRef.current - 1)}
        >
          <Rewind />
        </button>
        <button
          className="play"
          aria-label={paused ? 'Play simulation' : 'Pause simulation'}
          onClick={() => (paused ? restoreSpeedFactor() : setSpeedFactor(0))}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button
          aria-label="Forward one day"
          title="Forward one day"
          onClick={() => seek(clockRef.current + 1)}
        >
          <FastForward />
        </button>
        <button
          className="rate"
          aria-expanded={menu === 'speed'}
          aria-label="Simulation speed"
          onClick={() => toggle('speed')}
        >
          {rates.find(([value]) => value === speedFactor)?.[1] ?? 'Paused'}
          <ChevronDown />
        </button>
        {menu === 'speed' && (
          <div className="popup">
            {rates.map(([value, label]) => (
              <button
                key={value}
                aria-pressed={value === speedFactor}
                onClick={() => {
                  setSpeedFactor(value);
                  toggle(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <span className="hint">
        Drag to orbit <i>·</i> Scroll to zoom
      </span>
    </footer>
  );
}
