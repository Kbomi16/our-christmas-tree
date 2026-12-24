import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function Music() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    player.volume = 0.42;
    player.loop = true;
    if (!playing) {
      player.pause();
      return;
    }
    void player.play().catch(() => setPlaying(false));
  }, [playing]);

  return (
    <>
      <audio ref={audio} src="/merry-christmas.mp3" preload="none" />
      <button className="round" aria-label={playing ? "배경음 끄기" : "배경음 켜기"}
        aria-pressed={playing} onClick={() => setPlaying(!playing)}>
        {playing ? <Volume2 /> : <VolumeX />}
      </button>
    </>
  );
}
