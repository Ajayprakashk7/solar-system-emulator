import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export default function Sound() {
  const audio = useRef();
  const [active, setActive] = useState(false);
  useEffect(
    () => () => {
      audio.current?.context.close();
    },
    [],
  );
  function change() {
    if (!audio.current) {
      const context = new AudioContext();
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      for (const frequency of [73.42, 110, 146.83, 220.2, 293.66]) {
        const tone = context.createOscillator();
        tone.frequency.value = frequency;
        const lfo = context.createOscillator();
        lfo.frequency.value = frequency * 0.00031;
        const depth = context.createGain();
        depth.gain.value = 0.33;
        lfo.connect(depth).connect(tone.frequency);
        tone.connect(gain);
        tone.start();
        lfo.start();
      }
      audio.current = { context, gain };
    }
    const { context, gain } = audio.current;
    context.resume();
    gain.gain.setTargetAtTime(active ? 0 : 0.028, context.currentTime, active ? 0.08 : 0.45);
    setActive(!active);
  }
  return (
    <button aria-pressed={active} aria-label="Ambient sound" title="Ambient sound" onClick={change}>
      {active ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
