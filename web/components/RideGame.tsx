"use client";

import { useEffect, useRef, useState } from "react";

type Phase = "ready" | "playing" | "over";
type Thing = { kind: "rock" | "yak" | "fuel"; x: number; y: number; w: number; h: number; taken?: boolean };

const HEIGHT = 320;
const GROUND = 262;
const GRAVITY = 2_100;
const JUMP = 790;
const BIKE = { w: 62, h: 44 };
const bestKey = "bob-ride-best";

function freshRide() {
  return { distance: 0, bonus: 0, y: 0, vy: 0, scroll: 0, next: 420, things: [] as Thing[], flash: 0 };
}

function readBest() {
  try { return Number(localStorage.getItem(bestKey)) || 0; } catch { return 0; }
}

function ridge(ctx: CanvasRenderingContext2D, width: number, scroll: number, base: number, size: number, color: string, seed: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  for (let x = 0; x <= width + 8; x += 8) {
    const p = (x + scroll) / size + seed;
    ctx.lineTo(x, base - (Math.abs(Math.sin(p)) * 0.6 + Math.abs(Math.sin(p * 2.3 + 1)) * 0.3 + Math.sin(p * 5.1) * 0.05) * size * 0.62);
  }
  ctx.lineTo(width + 8, GROUND);
  ctx.fill();
}

function flags(ctx: CanvasRenderingContext2D, width: number, scroll: number) {
  const colors = ["#4a76a8", "#e8e4da", "#b5483d", "#5b8a5a", "#d9a441"];
  const gap = 330;
  for (let x = -(scroll % gap) - gap; x < width + gap; x += gap) {
    ctx.strokeStyle = "#6b625b";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x, 158); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, 160); ctx.quadraticCurveTo(x + gap / 2, 214, x + gap, 160); ctx.stroke();
    for (let i = 1; i < 15; i++) {
      const t = i / 15;
      ctx.fillStyle = colors[i % 5];
      ctx.fillRect(x + gap * t - 6, 160 + 2 * t * (1 - t) * 54, 12, 13);
    }
  }
}

function dzongHouse(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // Whitewashed Bhutanese house with a timber band and broad, flared roof.
  ctx.fillStyle = "#d8cbb0"; ctx.fillRect(-24, -28, 48, 28);
  ctx.fillStyle = "#6b3e32"; ctx.fillRect(-25, -19, 50, 5);
  ctx.fillStyle = "#a84e39"; ctx.fillRect(-20, -15, 40, 3);
  ctx.fillStyle = "#3b2926"; ctx.beginPath(); ctx.moveTo(-31, -28); ctx.lineTo(-23, -38); ctx.lineTo(23, -38); ctx.lineTo(31, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b56e43"; ctx.fillRect(-26, -29, 52, 3);
  ctx.fillStyle = "#47302a"; ctx.fillRect(-5, -15, 10, 15);
  ctx.fillStyle = "#334353"; ctx.fillRect(-17, -23, 7, 7); ctx.fillRect(10, -23, 7, 7);
  ctx.strokeStyle = "#b78a4e"; ctx.lineWidth = 1; ctx.strokeRect(-17, -23, 7, 7); ctx.strokeRect(10, -23, 7, 7);
  ctx.restore();
}

function chorten(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#c9bda5";
  ctx.fillRect(-15, -4, 30, 4); ctx.fillRect(-12, -14, 24, 10);
  ctx.beginPath(); ctx.moveTo(-9, -14); ctx.quadraticCurveTo(-8, -28, 0, -31); ctx.quadraticCurveTo(8, -28, 9, -14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a44b38"; ctx.fillRect(-12, -16, 24, 3); ctx.fillRect(-8, -25, 16, 2);
  ctx.fillStyle = "#d3a654"; ctx.fillRect(-2, -37, 4, 7); ctx.beginPath(); ctx.arc(0, -39, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#674338"; ctx.fillRect(-3, -9, 6, 5);
  ctx.restore();
}

function buddhaLandmark(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // A small, peaceful seated Buddha silhouette on a stepped monastery plinth.
  ctx.fillStyle = "#704437"; ctx.fillRect(-31, -8, 62, 8); ctx.fillRect(-25, -13, 50, 5);
  ctx.fillStyle = "#d6a654";
  ctx.beginPath(); ctx.ellipse(0, -18, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-16, -20); ctx.quadraticCurveTo(-14, -34, -7, -37); ctx.lineTo(-5, -46); ctx.quadraticCurveTo(0, -50, 5, -46); ctx.lineTo(7, -37); ctx.quadraticCurveTo(14, -34, 16, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -51, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f0d28a"; ctx.beginPath(); ctx.arc(0, -57, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8e593c"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-9, -38); ctx.quadraticCurveTo(0, -31, 9, -38); ctx.moveTo(-7, -30); ctx.lineTo(7, -30); ctx.stroke();
  ctx.restore();
}

function bhutanLandmarks(ctx: CanvasRenderingContext2D, width: number, scroll: number) {
  const spacing = 920;
  const offset = (scroll * 0.12) % spacing;
  for (let x = -spacing - offset; x < width + spacing; x += spacing) {
    dzongHouse(ctx, x + 105, 237, 0.9);
    chorten(ctx, x + 295, 240, 0.8);
    buddhaLandmark(ctx, x + 530, 235, 1.05);
    chorten(ctx, x + 765, 243, 0.65);
    dzongHouse(ctx, x + 850, 239, 0.62);
  }
}

function bike(ctx: CanvasRenderingContext2D, x: number, y: number, spin: number, lean: number) {
  ctx.save();
  ctx.translate(x + BIKE.w / 2, y - 12);
  ctx.rotate(lean);
  const beam = ctx.createLinearGradient(26, 0, 210, 0);
  beam.addColorStop(0, "#ffe2a366");
  beam.addColorStop(1, "#ffe2a300");
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(26, -18); ctx.lineTo(210, -40); ctx.lineTo(210, 14); ctx.fill();
  ctx.lineCap = ctx.lineJoin = "round";
  for (const wheel of [-21, 22]) {
    ctx.strokeStyle = "#0b0b0b"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(wheel, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#b9b2ab"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(wheel, 0, 8, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(wheel - Math.cos(a) * 8, -Math.sin(a) * 8); ctx.lineTo(wheel + Math.cos(a) * 8, Math.sin(a) * 8); ctx.stroke();
    }
  }
  ctx.strokeStyle = "#b9b2ab"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(13, -25); ctx.lineTo(8, -28); ctx.moveTo(-21, 0); ctx.lineTo(4, -4); ctx.stroke();
  ctx.fillStyle = "#3a3735"; ctx.fillRect(-9, -11, 18, 12);
  ctx.fillStyle = "#9b4b43";
  ctx.beginPath(); ctx.moveTo(-4, -13); ctx.quadraticCurveTo(4, -24, 15, -17); ctx.lineTo(12, -11); ctx.lineTo(-4, -11); ctx.fill();
  ctx.fillStyle = "#1c1c1c"; ctx.fillRect(-26, -16, 23, 5);
  ctx.fillStyle = "#ffe2a3"; ctx.beginPath(); ctx.arc(19, -19, 3.5, 0, Math.PI * 2); ctx.fill();
  // Bhutanese gho: knee-length striped wrap, folded into a kera, under a riding vest.
  ctx.fillStyle = "#442d2a";
  ctx.beginPath(); ctx.moveTo(-13, -21); ctx.lineTo(-3, -24); ctx.lineTo(7, -18); ctx.lineTo(10, -2);
  ctx.lineTo(4, 1); ctx.lineTo(-19, 0); ctx.lineTo(-22, -7); ctx.lineTo(-18, -15); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-13, -20); ctx.lineTo(-4, -23); ctx.lineTo(5, -17); ctx.lineTo(8, -3);
  ctx.lineTo(3, -1); ctx.lineTo(-17, -2); ctx.lineTo(-20, -8); ctx.closePath(); ctx.clip();
  ctx.fillStyle = "#8c4938"; ctx.fillRect(-23, -24, 34, 28);
  for (let stripe = -22; stripe < 12; stripe += 5) {
    ctx.fillStyle = stripe % 2 ? "#d09a58" : "#552e2b";
    ctx.fillRect(stripe, -22, 2, 28);
    ctx.fillStyle = "#d6c4a0"; ctx.fillRect(stripe + 2, -22, 1, 28);
  }
  ctx.strokeStyle = "#3a2926"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-23, -5); ctx.lineTo(11, -5); ctx.moveTo(-23, -3); ctx.lineTo(11, -3); ctx.stroke();
  ctx.restore();
  // Broad folded waist and crossed front panel are key gho details.
  ctx.fillStyle = "#d8c69f"; ctx.fillRect(-19, -11, 25, 4);
  ctx.fillStyle = "#eee5d2"; ctx.fillRect(-18, -10, 23, 1);
  ctx.fillStyle = "#69392f";
  ctx.beginPath(); ctx.moveTo(-13, -21); ctx.lineTo(-5, -23); ctx.lineTo(1, -16); ctx.lineTo(-5, -11); ctx.lineTo(-17, -14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#d6aa6c"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-11, -20); ctx.lineTo(-7, -17); ctx.lineTo(-11, -14); ctx.moveTo(-7, -21); ctx.lineTo(-3, -18); ctx.stroke();
  // Dark sleeveless motorcycle vest over the gho, with a small club-color detail.
  ctx.fillStyle = "#171717";
  ctx.beginPath(); ctx.moveTo(-11, -21); ctx.lineTo(-7, -32); ctx.lineTo(-2, -32); ctx.lineTo(3, -23); ctx.lineTo(1, -15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a84f39"; ctx.fillRect(-7, -26, 3, 4);
  ctx.strokeStyle = "#754638"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(1, -15); ctx.lineTo(-1, -7); ctx.stroke();
  ctx.strokeStyle = "#f1f0eb"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-1, -7); ctx.lineTo(3, -6); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = "#2a2a2a";
  ctx.beginPath(); ctx.moveTo(-5, -34); ctx.lineTo(3, -26); ctx.lineTo(9, -28); ctx.stroke();
  ctx.fillStyle = "#d8874b"; ctx.beginPath(); ctx.arc(-3, -44, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0b0b0b"; ctx.fillRect(-1, -47, 6, 5);
  ctx.restore();
}

function thing(ctx: CanvasRenderingContext2D, item: Thing) {
  const { x, y, w, h } = item;
  if (item.kind === "rock") {
    ctx.fillStyle = "#857a71";
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.15, y + h * 0.4); ctx.lineTo(x + w * 0.45, y); ctx.lineTo(x + w * 0.8, y + h * 0.25); ctx.lineTo(x + w, y + h); ctx.fill();
    ctx.fillStyle = "#a79b90";
    ctx.beginPath(); ctx.moveTo(x + w * 0.15, y + h * 0.4); ctx.lineTo(x + w * 0.45, y); ctx.lineTo(x + w * 0.5, y + h * 0.5); ctx.fill();
  } else if (item.kind === "yak") {
    ctx.fillStyle = "#2a1d17";
    for (const leg of [0.2, 0.34, 0.6, 0.73]) ctx.fillRect(x + w * leg, y + h * 0.65, 5, h * 0.35);
    ctx.fillStyle = "#4b3428";
    ctx.beginPath(); ctx.ellipse(x + w * 0.54, y + h * 0.48, w * 0.4, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(x + w * (0.2 + i * 0.1), y + h * 0.6); ctx.lineTo(x + w * (0.25 + i * 0.1), y + h * 0.9); ctx.lineTo(x + w * (0.32 + i * 0.1), y + h * 0.6); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(x + w * 0.13, y + h * 0.42, 10, 9, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e8e4da"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + w * 0.1, y + h * 0.25); ctx.quadraticCurveTo(x - 5, y + h * 0.12, x + 1, y - 2); ctx.moveTo(x + w * 0.2, y + h * 0.23); ctx.quadraticCurveTo(x + w * 0.34, y + h * 0.1, x + w * 0.27, y - 2); ctx.stroke();
    ctx.fillStyle = "#f1f0eb"; ctx.fillRect(x + w * 0.07, y + h * 0.36, 2.5, 2.5);
  } else if (!item.taken) {
    ctx.fillStyle = "#d8874b"; ctx.fillRect(x, y + 5, w, h - 5);
    ctx.fillRect(x + 3, y, 8, 6);
    ctx.strokeStyle = "#0b0b0b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 5, y + 10); ctx.lineTo(x + w - 5, y + h - 5); ctx.moveTo(x + w - 5, y + 10); ctx.lineTo(x + 5, y + h - 5); ctx.stroke();
  }
}

function hits(a: Thing, bikeX: number, lift: number) {
  const top = GROUND - lift - BIKE.h + 6;
  const bottom = GROUND - lift - 3;
  return a.x + a.w - 5 > bikeX + 10 && a.x + 5 < bikeX + BIKE.w - 10 && a.y + 5 < bottom && a.y + a.h > top;
}

export default function RideGame() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLElement>(null);
  const ride = useRef(freshRide());
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [record, setRecord] = useState(false);

  useEffect(() => { setBest(readBest()); }, []);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    let width = 0;
    let frame = 0;
    let last = 0;
    let onScreen = true;

    const draw = () => {
      const r = ride.current;
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, "#1b1a24"); sky.addColorStop(0.6, "#5b3a3c"); sky.addColorStop(1, "#c4774a");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, width, HEIGHT);
      ctx.fillStyle = "#f3c98b"; ctx.beginPath(); ctx.arc(width * 0.74, 128, 30, 0, Math.PI * 2); ctx.fill();
      ridge(ctx, width, r.scroll * 0.06, 215, 190, "#4a3740", 0.4);
      ridge(ctx, width, r.scroll * 0.16, 240, 130, "#33282c", 2.1);
      bhutanLandmarks(ctx, width, r.scroll);
      flags(ctx, width, r.scroll * 0.45);
      ctx.fillStyle = "#1c1a1a"; ctx.fillRect(0, GROUND, width, HEIGHT - GROUND);
      ctx.fillStyle = "#b9b2ab"; ctx.fillRect(0, GROUND, width, 2);
      for (let x = -(r.scroll % 90); x < width; x += 90) ctx.fillRect(x, GROUND + 27, 44, 4);
      r.things.forEach((item) => thing(ctx, item));
      const lean = r.y > 0 ? Math.max(-0.28, Math.min(0.22, -r.vy / 2_800)) : 0;
      bike(ctx, bikeX(), GROUND - r.y, r.scroll / 11, lean);
      if (r.flash > 0) {
        ctx.fillStyle = "#ffe2a3"; ctx.font = "700 16px sans-serif";
        ctx.fillText("+50", bikeX() + 18, GROUND - r.y - 78 - (0.7 - r.flash) * 30);
      }
    };
    const bikeX = () => Math.min(110, width * 0.1);
    const total = () => Math.floor(ride.current.distance / 10) + ride.current.bonus;

    const finish = () => {
      const result = total();
      const previous = readBest();
      setScore(result);
      setRecord(result > previous);
      if (result > previous) {
        setBest(result);
        try { localStorage.setItem(bestKey, String(result)); } catch { /* storage can be blocked */ }
      }
      setPhase("over");
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1_000));
      last = now;
      const r = ride.current;
      const base = 230 + Math.min(width, 1_000) * 0.13;
      const speed = Math.min(base * 1.9, base + r.distance * 0.018);
      r.distance += speed * dt;
      r.scroll += speed * dt;
      r.flash = Math.max(0, r.flash - dt);
      if (r.y > 0 || r.vy > 0) {
        r.vy -= GRAVITY * dt;
        r.y = Math.max(0, r.y + r.vy * dt);
        if (r.y === 0) r.vy = 0;
      }
      r.next -= speed * dt;
      if (r.next <= 0) {
        const roll = Math.random();
        if (roll < 0.25) r.things.push({ kind: "fuel", x: width + 20, y: GROUND - 118, w: 22, h: 28 });
        else if (roll < 0.62) { const size = 26 + Math.random() * 14; r.things.push({ kind: "rock", x: width + 20, y: GROUND - size, w: size * 1.3, h: size }); }
        else r.things.push({ kind: "yak", x: width + 20, y: GROUND - 48, w: 68, h: 48 });
        r.next = speed * (1.05 + Math.random() * 0.95);
      }
      let crashed = false;
      r.things.forEach((item) => {
        item.x -= speed * dt;
        if (item.taken || !hits(item, bikeX(), r.y)) return;
        if (item.kind === "fuel") { item.taken = true; r.bonus += 50; r.flash = 0.7; }
        else crashed = true;
      });
      r.things = r.things.filter((item) => item.x + item.w > -20);
      draw();
      if (meter.current) meter.current.textContent = String(total());
      if (crashed) { frame = 0; finish(); }
      else frame = requestAnimationFrame(step);
    };

    const sync = () => {
      const active = phase === "playing" && onScreen && !document.hidden;
      if (active && !frame) { last = performance.now(); frame = requestAnimationFrame(step); }
      if (!active && frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = element.clientWidth;
      element.width = Math.round(width * ratio);
      element.height = HEIGHT * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    });
    const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); });
    resize.observe(element);
    visibility.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [phase]);

  const act = () => {
    if (phase === "playing") {
      if (ride.current.y === 0) ride.current.vy = JUMP;
      return;
    }
    ride.current = freshRide();
    setPhase("playing");
  };

  const challenge = () => {
    const text = `I scored ${score} on the Band of Brothers mountain ride. Beat that, brother! ${window.location.origin}/#ride-game`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="ride-game">
      <div className="ride-game__stage">
        <canvas ref={canvas} aria-hidden="true" />
        <button
          type="button"
          className="ride-game__touch"
          aria-label={phase === "playing" ? "Jump" : "Start the ride"}
          onPointerDown={(event) => { if (phase === "playing" && event.button === 0) act(); }}
          onClick={() => { if (phase === "ready") act(); }}
          onKeyDown={(event) => {
            if (event.key !== " " && event.key !== "Enter" && event.key !== "ArrowUp") return;
            event.preventDefault();
            if (!event.repeat) act();
          }}
        />
        <p className="ride-game__score"><span>Score <b ref={meter}>0</b></span><span>Best <b>{best}</b></span></p>
        {phase === "ready" && <div className="ride-game__panel is-ready"><strong>Tap to ride</strong><p>Tap or press space to jump rocks and yaks. Grab fuel for +50.</p></div>}
        {phase === "over" && (
          <div className="ride-game__panel">
            <strong role="status">{record ? "New best" : "Ride over"}: {score}</strong>
            <p>{record ? "Nobody rides these mountains like you." : "Every rider goes down once. Get back up."}</p>
            <div><button type="button" onClick={act}>Ride again</button><button type="button" onClick={challenge}>Challenge a brother</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
