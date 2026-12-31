"use client";

import { useCallback, useEffect, useState } from "react";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  audio: AudioContext,
  freq: number,
  offset: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + offset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playBallSound() {
  const audio = getCtx();
  if (!audio) return;
  tone(audio, 660, 0, 0.16, 0.08, "triangle");
  tone(audio, 990, 0.08, 0.2, 0.06, "sine");
}

export function playWinSound() {
  const audio = getCtx();
  if (!audio) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => tone(audio, freq, i * 0.11, 0.34, 0.09, "triangle"));
}

export function useSoundEnabled() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem("bingo:sound");
        if (raw !== null) setEnabled(raw === "1");
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggle = useCallback(() => {
    setEnabled((v) => {
      const nv = !v;
      try {
        localStorage.setItem("bingo:sound", nv ? "1" : "0");
      } catch {
        /* ignore */
      }
      if (nv) playBallSound();
      return nv;
    });
  }, []);

  return { enabled, toggle };
}
