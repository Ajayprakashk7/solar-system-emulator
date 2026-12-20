import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, VolumeOff } from 'lucide-react';

const recordings = {
  System: ['Voyager 1', 'Interstellar plasma waves mixed with a soft musical drone.'],
  Sun: ['SOHO · MDI', 'Solar oscillations sped up into the audible range.'],
  Mercury: ['BepiColombo · ISA', 'Spacecraft vibrations during a Mercury flyby, compressed in time.'],
  Venus: [
    'Parker Solar Probe · FIELDS',
    'Radio emissions from the ionosphere of Venus converted to sound.',
  ],
  Earth: ['Van Allen Probes · EMFISIS', 'Chorus waves in Earth’s radiation belts.'],
  Mars: ['Perseverance · SuperCam', 'Martian wind recorded by the rover’s microphone.'],
  Jupiter: ['Voyager 1', 'Chorus waves near Jupiter played at quarter speed.'],
  Saturn: ['Cassini · RPWS', 'Auroral radio emissions shifted into the audible range.'],
  Uranus: ['Voyager 2 · PWS', 'Electrical waves measured during the Uranus flyby in 1986.'],
  Neptune: ['Voyager 2 · PWS', 'Electrical waves measured during the Neptune flyby in 1989.'],
};

export function SoundCredits({ body }) {
  const name = body?.name ?? 'System';
  const [mission, description] = recordings[name];
  return (
    <div className="sound-credit">
      <strong>
        {name} audio · {mission}
      </strong>
      <p>{description}</p>
      <a href={'/audio/credits.html#' + name} target="_blank" rel="noreferrer">
        Sources and licenses ↗
      </a>
    </div>
  );
}

export default function Sound({ body }) {
  const name = body?.name ?? 'System';
  const track = '/audio/' + name.toLowerCase() + '.mp3';
  const player = useRef();
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reuse the element unlocked by the first tap, even across rapid camera changes.
  function play(audio, src) {
    if (audio.getAttribute('src') !== src) audio.src = src;
    audio.play().catch((error) => {
      if (error.name === 'AbortError' || audio.getAttribute('src') !== src) return;
      setActive(false);
      setFailed(true);
    });
  }

  useEffect(() => {
    if (!active) return;
    const audio = player.current;
    function sync() {
      if (document.hidden) audio.pause();
      else if (audio.paused || audio.getAttribute('src') !== track) play(audio, track);
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      audio.pause();
    };
  }, [active, track]);

  function toggle() {
    setFailed(false);
    if (!active) play(player.current, track);
    setActive(!active);
  }

  const title = failed ? 'Audio unavailable. Tap to retry' : name + ' · ' + recordings[name][1];
  return (
    <>
      <audio ref={player} loop playsInline preload="none" />
      <button aria-pressed={active} aria-label="Space audio" title={title} onClick={toggle}>
        {failed ? <VolumeOff /> : active ? <Volume2 /> : <VolumeX />}
      </button>
      {failed && (
        <span role="status" className="audio-error">
          {title}
        </span>
      )}
    </>
  );
}
