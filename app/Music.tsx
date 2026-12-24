import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";

// A quiet music-box arrangement of Jingle Bells, played only after a tap.
const tune = [
  4,4,4,null,4,4,4,null,4,7,0,2,4,null,null,null,
  5,5,5,5,5,4,4,4,4,2,2,4,2,null,7,null,
  4,4,4,null,4,4,4,null,4,7,0,2,4,null,null,null,
  5,5,5,5,5,4,4,4,7,7,5,2,0,null,null,null,
];

export default function Music() {
  const [audio, setAudio] = useState<AudioContext | null>(null);
  useEffect(() => {
    if (!audio) return;
    function play(context: AudioContext) {
      const start = context.currentTime;
      tune.forEach((note, i) => {
        if (note === null) return;
        const time = start + i * 0.35;
        const oscillator = context.createOscillator();
        oscillator.frequency.value = 523.25 * 2 ** (note / 12);
        const envelope = context.createGain();
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(0.064, time + 0.012);
        envelope.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);
        oscillator.connect(envelope).connect(context.destination);
        oscillator.start(time);
        oscillator.stop(time + 1.4);
      });
    }
    play(audio);
    const timer = setInterval(() => play(audio), tune.length * 350 + 2000);
    return () => {
      clearInterval(timer);
      void audio.close();
    };
  }, [audio]);

  return (
    <button className="round" aria-label={audio ? "음악 끄기" : "음악 켜기"}
      aria-pressed={!!audio} onClick={() => setAudio(audio ? null : new AudioContext())}>
      {audio ? <Volume2/> : <VolumeX/>}
    </button>
  );
}
