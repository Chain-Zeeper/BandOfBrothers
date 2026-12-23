"use client";

import { useEffect, useRef } from "react";
import BikeIcon from "@/components/BikeIcon";

/** A little bike that rides along the bottom of the header as the page scrolls. */
export default function RideProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    let last = window.scrollY;
    const update = () => {
      frame = 0;
      const bar = ref.current;
      if (!bar) return;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty("--ride", String(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0));
      if (Math.abs(y - last) > 1) bar.style.setProperty("--face", y < last ? "-1" : "1");
      last = y;
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  return (
    <div ref={ref} className="ride-progress" aria-hidden="true">
      <span className="ride-progress__line" />
      <span className="ride-progress__lane"><BikeIcon className="ride-progress__bike" /></span>
    </div>
  );
}
