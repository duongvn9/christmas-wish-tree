'use client';
import { useEffect, useRef, useState } from 'react';

const OFF = 'music-off';

// Background music. Browsers block autoplay, so it starts on the first tap/key unless the visitor turned it off before.
export default function Music() {
  const audio = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    audio.current.volume = 0.4;
    if (localStorage.getItem(OFF)) return;
    const start = (e) => {
      if (e.target.closest?.('.music-btn')) return; // the button handles its own tap
      stop();
      audio.current.play().then(() => setOn(true), () => {});
    };
    const stop = () => ['pointerup', 'keydown'].forEach((t) => window.removeEventListener(t, start));
    ['pointerup', 'keydown'].forEach((t) => window.addEventListener(t, start));
    return stop;
  }, []);

  const toggle = () => {
    if (on) {
      audio.current.pause();
      localStorage.setItem(OFF, '1');
      setOn(false);
    } else {
      localStorage.removeItem(OFF);
      audio.current.play().then(() => setOn(true), () => {});
    }
  };

  return (
    <>
      <audio ref={audio} src="/music/o-holy-night.m4a" loop preload="none" />
      <button type="button" className="icon-btn music-btn" onClick={toggle} aria-label={on ? 'Tắt nhạc' : 'Bật nhạc'} aria-pressed={on}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
          {on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
        </svg>
      </button>
    </>
  );
}
