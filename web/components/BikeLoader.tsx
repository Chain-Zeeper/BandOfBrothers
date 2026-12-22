"use client";

import { useEffect, useState } from "react";

export default function BikeLoader() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const started = performance.now();
    const duration = 2400;
    let frame = 0;

    const update = (now: number) => {
      const amount = Math.min((now - started) / duration, 1);
      setProgress(Math.round(amount * 100));
      if (amount < 1) frame = requestAnimationFrame(update);
      else window.setTimeout(() => setVisible(false), 850);
    };

    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="bike-loader" role="status" aria-live="polite" aria-label={`Loading, ${progress}%`}>
      <div className="bike-loader__brand">Band of Brothers <span>MC · Bhutan</span></div>
      <div className="bike-loader__road" aria-hidden="true">
        <div className="bike-loader__rider" style={{ left: `${progress}%` }}>
          <svg viewBox="0 0 120 72" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="28" cy="54" r="13" stroke="currentColor" strokeWidth="4" />
            <circle cx="91" cy="54" r="13" stroke="currentColor" strokeWidth="4" />
            <path d="M28 54 43 33h18l14 21H46L36 40m25-7 13-10h12l9 31M49 33l-7-9h13l7 9m5-19 8-8 8 4-5 7m-6 5 9 5m-20 7 9-12 11 2" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 54h9m91 0h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
        <div className="bike-loader__track"><span style={{ width: `${progress}%` }} /></div>
      </div>
      <div className="bike-loader__number"><span>RIDE IN PROGRESS</span><strong>{progress}<small>%</small></strong></div>
    </div>
  );
}
