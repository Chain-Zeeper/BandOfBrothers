"use client";

import { useEffect, useRef, useState } from "react";

type Engine = { context: AudioContext; low: OscillatorNode; high: OscillatorNode; filter: BiquadFilterNode; gain: GainNode };

const ticks = Array.from({ length: 9 }, (_, i) => -120 + i * 30);

function startEngine(): Engine | null {
  try {
    const context = new AudioContext();
    const low = context.createOscillator();
    const high = context.createOscillator();
    const highGain = context.createGain();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    low.type = "sawtooth";
    high.type = "square";
    highGain.gain.value = 0.35;
    filter.type = "lowpass";
    gain.gain.value = 0;
    low.connect(filter);
    high.connect(highGain).connect(filter);
    filter.connect(gain).connect(context.destination);
    low.start();
    high.start();
    return { context, low, high, filter, gain };
  } catch {
    return null;
  }
}

/** Press and hold to rev. Moves the needle, lights the hero and plays a synthesised engine. */
export default function RevGauge() {
  const root = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGGElement>(null);
  const engine = useRef<Engine | null>(null);
  const held = useRef(false);
  const rpm = useRef(0);
  const frame = useRef(0);
  const mutedRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [redline, setRedline] = useState(false);

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    void engine.current?.context.close();
    engine.current = null;
  }, []);

  const run = () => {
    const hero = root.current?.closest<HTMLElement>(".hero-section");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1_000));
      last = now;
      rpm.current = Math.max(0, Math.min(1, rpm.current + (held.current ? 1.1 : -0.85) * dt));
      const level = rpm.current;
      if (level >= 1) setRedline(true);
      const flutter = level > 0.95 && !calm ? Math.sin(now / 18) * 0.02 : 0;
      needle.current?.setAttribute("transform", `rotate(${-120 + (level + flutter) * 240} 60 60)`);
      hero?.style.setProperty("--rev", level.toFixed(3));
      if (!calm) hero?.style.setProperty("--shake", `${(Math.sin(now / 11) * level * 2.5).toFixed(2)}px`);

      const audio = engine.current;
      if (audio) {
        const at = audio.context.currentTime;
        const pitch = 34 + level * 120;
        audio.low.frequency.setTargetAtTime(pitch, at, 0.03);
        audio.high.frequency.setTargetAtTime(pitch / 2, at, 0.03);
        audio.filter.frequency.setTargetAtTime(180 + level * 1_100, at, 0.04);
        audio.gain.gain.setTargetAtTime(mutedRef.current || level === 0 ? 0 : 0.07 + level * 0.09, at, 0.05);
      }

      if (level > 0 || held.current) {
        frame.current = requestAnimationFrame(tick);
      } else {
        frame.current = 0;
        setRedline(false);
        hero?.style.setProperty("--shake", "0px");
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  const press = () => {
    held.current = true;
    if (!mutedRef.current) {
      engine.current ??= startEngine();
      void engine.current?.context.resume();
    }
    if (!frame.current) run();
  };
  const release = () => { held.current = false; };

  return (
    <div ref={root} className="rev-gauge">
      <button
        type="button"
        className="rev-gauge__dial"
        aria-label="Hold to rev the engine"
        onPointerDown={(event) => { if (event.button === 0) { event.currentTarget.setPointerCapture(event.pointerId); press(); } }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); if (!event.repeat) press(); } }}
        onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") release(); }}
      >
        <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="57" className="rev-gauge__face" />
          {ticks.map((angle, i) => (
            <g key={angle} transform={`rotate(${angle} 60 60)`}>
              <path d="M60 9v9" stroke={i > 6 ? "#e2604f" : "#f1f0eb"} strokeWidth="2.4" />
              <text x="60" y="29" textAnchor="middle" transform={`rotate(${-angle} 60 26)`} fill={i > 6 ? "#e2604f" : "#b9b2ab"}>{i}</text>
            </g>
          ))}
          <g ref={needle} transform="rotate(-120 60 60)"><path d="M60 66V17" stroke="#d8874b" strokeWidth="3" strokeLinecap="round" /></g>
          <circle cx="60" cy="60" r="6" fill="#d8874b" />
          <text x="60" y="102" textAnchor="middle" fill="#b9b2ab">x1000</text>
        </svg>
      </button>
      <p className={redline ? "is-redline" : ""}>{redline ? "Redline! Let's ride." : "Hold to rev"}</p>
      <button type="button" className="rev-gauge__mute" aria-pressed={muted} onClick={() => { mutedRef.current = !muted; setMuted(!muted); }}>{muted ? "Sound off" : "Sound on"}</button>
    </div>
  );
}
