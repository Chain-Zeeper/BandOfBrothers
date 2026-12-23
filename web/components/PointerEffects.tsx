"use client";

import { useEffect } from "react";

const tiltTargets = ".value-card,.leader-card,.brm-goals .brm-card";

/** Mouse-only touches: cards lean toward the cursor and the hero gets a headlight. */
export default function PointerEffects() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    let event: PointerEvent | null = null;
    const apply = () => {
      frame = 0;
      if (!(event?.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>(`${tiltTargets},[data-headlight]`);
      if (!target) return;
      const box = target.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      target.style.setProperty("--px", `${(x * 100).toFixed(1)}%`);
      target.style.setProperty("--py", `${(y * 100).toFixed(1)}%`);
      target.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
      target.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
    };
    const move = (next: PointerEvent) => {
      event = next;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
    };
  }, []);

  return null;
}
