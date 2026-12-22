'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Telescope,
  Rocket,
  Pause,
  Play,
  Focus,
  ScanEye,
  Rotate3D,
  Maximize,
  Minimize,
  Minus,
  Orbit,
  Plus,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import bodies from './lib/planetsData';
import overview from './lib/overview.json';
import Orrery from './Orrery';
import { defaultView, resetView, zoomBy } from './motion/useGestures';
import SolarSystemProviders from './SolarSystemProviders';
import { useCameraContext } from './contexts/CameraContext';
import { useSelectedPlanet } from './contexts/SelectedPlanetContext';
import { useSpeedControl } from './contexts/SpeedControlContext';
import Encounters from './ui/Encounters';
import FlightDeck from './ui/FlightDeck';
import PlanetDetail from './ui/PlanetDetailBoundary';
import Sound, { SoundCredits } from './ui/Sound';
import Playback, { rates } from './ui/Playback';

const captions = [
  'At the heart of our solar system, a star that powers life on Earth.',
  'The smallest planet races around the Sun in just 88 Earth days.',
  'Beneath a thick blanket of clouds lies the hottest surface of any planet.',
  'Our ocean world, wrapped in a thin atmosphere that sustains life.',
  'Iron minerals give the Red Planet its distinctive rusty hue.',
  'The largest planet in our solar system, home to the Great Red Spot.',
  'A gas giant famed for its spectacular rings, a vast system of ice and rock particles.',
  'A pale blue ice giant that spins almost entirely on its side.',
  'The outermost planet, a blue world swept by powerful winds.',
];

function Mark({ logo = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 54 34"
      fill="none"
      stroke="currentColor"
      strokeWidth={logo ? 1.15 : 1.8}
    >
      <g transform="rotate(-24 27 17)">
        <ellipse cx="27" cy="17" rx="26" ry={logo ? 12 : 5} />
        {logo ? (
          <>
            <ellipse cx="27" cy="17" rx="15" ry="7" />
            <circle cx="27" cy="17" r="2" fill="currentColor" />
            <circle cx="49" cy="23" r="2.7" fill="currentColor" />
          </>
        ) : (
          <circle cx="27" cy="17" r="13" />
        )}
      </g>
    </svg>
  );
}

function Explorer({ onReady }) {
  const [selected, select] = useSelectedPlanet();
  const { cameraState, setCameraState } = useCameraContext();
  const details = cameraState === 'DETAIL_VIEW';
  const body = selected?.parentPlanetData ?? selected;
  const last = useRef(body ?? bodies[6]);
  const controls = useRef({ ...defaultView });
  const [immersive, setImmersive] = useState(false);
  const [target, setTarget] = useState(null);
  const [touring, setTouring] = useState(false);
  const [clearSky, setClearSky] = useState(false);
  const [flybys, setFlybys] = useState(false);
  const flybyButton = useRef(null);
  const [rotating, setRotating] = useState(false);
  const takeControl = useCallback(() => {
    setTouring(false);
    setRotating(false);
  }, []);
  const reset = useCallback(() => {
    takeControl();
    resetView(controls);
  }, [takeControl]);
  const labelsRef = useRef([]);
  const starNamesRef = useRef(null);
  const dock = useRef();
  const [menu, setMenu] = useState(null);
  const [full, setFull] = useState(false);
  const [options, configure] = useState({
    paths: true,
    names: true,
    starNames: false,
    showSatellites: false,
    sunlight: false,
  });
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const { speedFactor, setSpeedFactor, restoreSpeedFactor } = useSpeedControl();
  const toggle = (name) => setMenu((open) => (open === name ? null : name));
  const fly = useCallback((destination) => {
    setTouring(false);
    setTarget(destination);
    Object.assign(controls.current, { zoom: 1, panX: 0, panY: 0, spin: 0, tilt: 0 });
    setMenu(null);
  }, []);
  const step = useCallback(
    (delta) =>
      fly(bodies[((target?.id ?? (delta > 0 ? -1 : 0)) + delta + bodies.length) % bodies.length]),
    [target, fly],
  );
  const switchMode = useCallback(
    (enabled) => {
      reset();
      fly(null);
      setClearSky(false);
      setImmersive(enabled);
    },
    [reset, fly],
  );
  useEffect(() => {
    if (!touring) return;
    const timer = setInterval(() => {
      setTarget((current) => bodies[((current?.id ?? -1) + 1) % bodies.length]);
      controls.current.zoom = 1;
    }, 10000);
    return () => clearInterval(timer);
  }, [touring]);
  const pick = useCallback(
    (planet, expand = false) => {
      if (immersive) {
        fly(planet);
        return;
      }
      if (planet) last.current = planet;
      select(planet);
      reset();
      setMenu(null);
      setCameraState(expand ? 'DETAIL_VIEW' : planet ? 'PORTRAIT' : 'SYSTEM');
      const url = new URL(window.location.href);
      if (planet) url.searchParams.set('body', planet.name);
      else url.searchParams.delete('body');
      history.replaceState(null, '', url);
    },
    [select, setCameraState, reset, immersive, fly],
  );

  useEffect(() => {
    const strip = dock.current;
    const el = strip?.querySelector('[aria-pressed=true]');
    if (!el) return;
    // Only scroll the thumbnail strip. scrollIntoView also moves clipped ancestors.
    const center = (behavior) =>
      strip.scrollTo({
        left: el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2,
        behavior,
      });
    center(reduced ? 'instant' : 'smooth');
    const resize = () => center('instant');
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [body, details, reduced]);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(query.matches);
    const fullscreen = () => setFull(!!document.fullscreenElement);
    function close(e) {
      if (!e.target.closest('.popup,.date,.transport,.tools')) setMenu(null);
    }
    function key(e) {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector('[aria-modal=true],dialog[open]')
      )
        return;
      if (e.key === 'Escape' && menu) {
        setMenu(null);
        return;
      }
      if (e.target.matches('input,select,textarea')) return;
      if (immersive && e.key === 'Escape') switchMode(false);
      else if (immersive && ['=', '+', '-'].includes(e.key)) {
        takeControl();
        zoomBy(controls, e.key === '-' ? 0.8 : 1.25);
      } else if (immersive && /^[wasd]$/i.test(e.key)) {
        takeControl();
        const key = e.key.toLowerCase();
        const view = controls.current;
        if (key === 'a' || key === 'd') view.yaw += key === 'd' ? 0.14 : -0.14;
        else view.pitch += key === 'w' ? 0.1 : -0.1;
      } else if (immersive && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
        step(e.key === 'ArrowRight' ? 1 : -1);
      else if (/^[0-8]$/.test(e.key)) pick(bodies[Number(e.key)]);
      else if (['Home', 'h', 'H', 'Escape'].includes(e.key)) pick(null);
      else if (e.key === ' ' && !e.target.closest('button')) {
        if (speedFactor) setSpeedFactor(0);
        else restoreSpeedFactor();
      } else if (e.key === 'r' || e.key === 'R') reset();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        pick(bodies[((body?.id ?? 0) + (e.key === 'ArrowRight' ? 1 : 8)) % 9]);
      else if (['ArrowUp', 'ArrowDown', '=', '-', '+'].includes(e.key)) {
        const next =
          rates.findIndex(([value]) => value === speedFactor) +
          (['ArrowDown', '-'].includes(e.key) ? -1 : 1);
        setSpeedFactor(rates[Math.min(rates.length - 1, Math.max(0, next))][0]);
      } else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    document.addEventListener('fullscreenchange', fullscreen);
    document.addEventListener('pointerdown', close);
    query.addEventListener('change', motion);
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', fullscreen);
      document.removeEventListener('pointerdown', close);
      query.removeEventListener('change', motion);
    };
  }, [
    body,
    menu,
    pick,
    reset,
    restoreSpeedFactor,
    setSpeedFactor,
    speedFactor,
    immersive,
    step,
    switchMode,
    takeControl,
  ]);

  return (
    <div
      className={
        'explorer ' +
        (body ? 'portrait' : 'system') +
        (details ? ' detail' : '') +
        (immersive ? ' immersive' : '') +
        (clearSky ? ' clear-sky' : '')
      }
    >
      <Orrery
        onReady={onReady}
        {...options}
        {...{
          body,
          details,
          pick,
          labelsRef,
          starNamesRef,
          controls,
          reduced,
          rotating,
          immersive,
          target,
          touring,
          takeControl,
          obscured: flybys,
        }}
      />
      {!body &&
        !target &&
        !clearSky &&
        options.names &&
        bodies.map((b) => (
          <button
            key={b.id}
            className="marker"
            ref={(el) => {
              labelsRef.current[b.id] = el;
            }}
            onClick={() => pick(b)}
          >
            {b.name}
          </button>
        ))}
      {immersive && options.starNames && !clearSky && (
        <div className="star-names" ref={starNamesRef} aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      )}
      <header className="mast">
        {immersive ? (
          <button className="exit-flight" onClick={() => switchMode(false)}>
            <ArrowLeft />
            Exit immersive
          </button>
        ) : (
          <>
            <button className="brand" aria-label="Solar System overview" onClick={() => pick(null)}>
              <Mark logo />
              <span>Solar System</span>
            </button>
            <div className="modes">
              <button onClick={() => pick(null)} aria-pressed={!body}>
                <Orbit />
                System
              </button>
              <button onClick={() => pick(last.current)} aria-pressed={!!body}>
                <Mark />
                Planet
              </button>
            </div>
          </>
        )}
        <div className="tools">
          <Sound body={target ?? body} />
          {immersive && (
            <>
              <button
                aria-label={speedFactor ? 'Pause simulation' : 'Play simulation'}
                onClick={() => (speedFactor ? setSpeedFactor(0) : restoreSpeedFactor())}
              >
                {speedFactor ? <Pause /> : <Play />}
              </button>
              <button
                className="hide-flight"
                aria-label={clearSky ? 'Show controls' : 'Hide controls'}
                onClick={() => {
                  setMenu(null);
                  setClearSky(!clearSky);
                }}
              >
                {clearSky ? <Eye /> : <EyeOff />}
              </button>
            </>
          )}
          <button
            aria-label="View settings"
            title="View settings"
            aria-expanded={menu === 'settings'}
            onClick={() => toggle('settings')}
          >
            <Settings />
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              title="Toggle fullscreen"
              onClick={() =>
                full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
          {menu === 'settings' && (
            <section className="popup">
              <h2>View settings</h2>
              {Object.entries({
                paths: immersive ? 'Orbit paths' : 'Orbit paths in System',
                names: immersive ? 'World names' : 'Names in System',
                ...(immersive
                  ? { starNames: 'Bright star names' }
                  : { showSatellites: 'Moons in Planet' }),
                sunlight: 'Light from the Sun',
              }).map(([key, title]) => (
                <label key={key}>
                  {title}
                  <input
                    type="checkbox"
                    checked={options[key]}
                    onChange={() => configure({ ...options, [key]: !options[key] })}
                  />
                </label>
              ))}
              <SoundCredits body={target ?? body} />
              {immersive && (
                <p>
                  <a className="sky-credit" href="/sky/stars.txt" target="_blank" rel="noreferrer">
                    Sky credits · NASA SVS and HYG v4.2, David Nash / Astronexus (CC BY-SA 4.0)
                  </a>
                </p>
              )}
              <p>
                Drag to orbit and pinch to zoom. Slide two fingers or Shift + drag to pan the map.
                {immersive &&
                  ' Moving the camera stops the tour. Use W, A, S, D to orbit and + or − to zoom.'}
              </p>
              <p>
                Sizes and distances are compressed. Enable solar lighting to see the day and night
                sides.
              </p>
              <p>0–8 select a body · H opens System · R resets the camera · Space pauses time</p>
            </section>
          )}
        </div>
      </header>
      {body && !details && (
        <section key={body.id} className="caption" aria-live="polite">
          <div className="kind">
            {String(body.id).padStart(2, '0')} <span>/</span>{' '}
            {body.isSun ? 'Star' : body.displayStats.classification}
          </div>
          <h1>{body.name}</h1>
          <p>{captions[body.id]}</p>
          <button onClick={() => pick(body, true)}>
            Explore {body.name}
            <ArrowUpRight />
          </button>
        </section>
      )}
      {immersive && !clearSky && (
        <FlightDeck
          target={target}
          fly={fly}
          step={step}
          touring={touring}
          overview={() => {
            reset();
            fly(null);
          }}
          toggleTour={() => {
            if (!touring) {
              reset();
              setTarget(bodies[0]);
            }
            setTouring(!touring);
          }}
        />
      )}
      {flybys && (
        <Encounters
          onClose={() => {
            setFlybys(false);
            flybyButton.current?.focus({ preventScroll: true });
          }}
        />
      )}
      {!body && !immersive && (
        <div className="views" role="group" aria-label="System camera">
          <button
            onClick={() => {
              reset();
              controls.current.zoom = 2.25;
            }}
          >
            <Focus />
            Inner planets
          </button>
          <button
            onClick={() => {
              reset();
              controls.current.overhead = 1;
            }}
          >
            <ScanEye />
            Top view
          </button>
          <button aria-pressed={rotating} onClick={() => setRotating(!rotating)}>
            <Rotate3D />
            Auto orbit
          </button>
          <button className="enter-flight" onClick={() => switchMode(true)}>
            <Rocket />
            Immersive
          </button>
          <button
            ref={flybyButton}
            className="flybys"
            aria-haspopup="dialog"
            onClick={() => setFlybys(true)}
          >
            <Telescope />
            Earth flybys
          </button>
          <small>Drag to orbit · Pinch to zoom · Two fingers to pan</small>
        </div>
      )}
      <div className="zoom">
        {immersive && !reduced && (
          <button
            aria-label="Auto orbit"
            title="Auto orbit"
            aria-pressed={rotating}
            onClick={() => {
              setTouring(false);
              setRotating(!rotating);
            }}
          >
            <Rotate3D />
          </button>
        )}
        <button
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => {
            takeControl();
            zoomBy(controls, 1.25);
          }}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => {
            takeControl();
            zoomBy(controls, 0.8);
          }}
        >
          <Minus />
        </button>
        <button aria-label="Reset camera" title="Reset camera" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
      {!details && !immersive && (
        <nav className="dock" aria-label="Celestial bodies" ref={dock}>
          {bodies.map((b) => (
            <button
              key={b.id}
              aria-label={b === body ? 'Selected ' + b.name : 'Explore ' + b.name}
              aria-pressed={b === body}
              onClick={() => pick(b, b === body)}
            >
              <span className="thumb" data-body={b.name}>
                <span style={{ backgroundImage: 'url(' + overview[b.texturePath] + ')' }} />
              </span>
              {b.name}
            </button>
          ))}
        </nav>
      )}
      {!immersive && <Playback menu={menu} toggle={toggle} />}
      {details && (
        <>
          <PlanetDetail />
          <button
            className="leave"
            onClick={() => pick(null)}
            aria-label={'Close ' + selected.name + ' and return to the Solar System overview'}
          >
            <X />
          </button>
        </>
      )}
    </div>
  );
}

export default function SolarSystem({ onReady }) {
  return (
    <SolarSystemProviders>
      <Explorer onReady={onReady} />
    </SolarSystemProviders>
  );
}
