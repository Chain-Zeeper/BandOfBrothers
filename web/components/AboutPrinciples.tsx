"use client";

import { useRef, useState } from "react";

const principles = [
  ["Respect & Equality", "Every rider is valued equally, regardless of background or experience."],
  ["Support & Loyalty", "We stand by each other, on and off the road."],
  ["Shared Experiences", "Our bonds are built one ride at a time."],
  ["Honesty & Trust", "We speak openly and keep our word."],
  ["Inclusivity & Acceptance", "We welcome riders from all walks of life."],
  ["Commitment & Dedication", "We show up and stay committed to the club."],
  ["Safety & Responsibility", "We ride safe and look out for one another."],
  ["Growth & Learning", "We learn from each other and grow as riders."],
  ["Internal Harmony", "We seek harmony within, not competition with others."],
  ["Collective Identity", "Without our members, the name means nothing."],
];

function Arrow({ direction }: { direction: "left" | "right" }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d={direction === "left" ? "M19 12H5m0 0 7-7m-7 7 7 7" : "M5 12h14m0 0-7-7m7 7-7 7"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function AboutPrinciples() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const move = (direction: -1 | 1) => {
    const element = track.current;
    if (!element) return;
    const card = element.querySelector<HTMLElement>(".principle-card");
    element.scrollBy({ left: direction * ((card?.offsetWidth ?? element.clientWidth) + 24), behavior: "smooth" });
  };

  const updateActive = () => {
    const element = track.current;
    if (!element) return;
    const card = element.querySelector<HTMLElement>(".principle-card");
    const step = (card?.offsetWidth ?? element.clientWidth) + 24;
    const atEnd = element.scrollLeft >= element.scrollWidth - element.clientWidth - 2;
    setActive(atEnd ? principles.length - 1 : Math.min(principles.length - 1, Math.round(element.scrollLeft / step)));
  };

  return (
    <section className="about-section about-principles">
      <div className="about-wide">
        <div className="mb-8 flex items-center justify-between gap-6">
          <h2 className="about-heading">The principles that guide us.</h2>
          <div className="flex gap-3">
            <button type="button" className="about-arrow" onClick={() => move(-1)} aria-label="Previous principle"><Arrow direction="left" /></button>
            <button type="button" className="about-arrow" onClick={() => move(1)} aria-label="Next principle"><Arrow direction="right" /></button>
          </div>
        </div>
        <div ref={track} className="principles-track" onScroll={updateActive}>
          {principles.map(([title, description], index) => (
            <article key={title} className={`principle-card ${active === index ? "is-active" : ""}`}>
              <span className="principle-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="principle-progress">
          <span className="font-display text-lg">{String(active + 1).padStart(2, "0")} / 10</span>
          <div className="principle-progress__track">
            <span className="principle-progress__fill" style={{ width: `${((active + 1) / principles.length) * 100}%` }} />
            <span className="principle-bike" style={{ left: `${(active / (principles.length - 1)) * 100}%` }} aria-hidden="true">
              <svg viewBox="0 0 48 30" fill="none">
                <circle cx="10" cy="22" r="5" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="38" cy="22" r="5" stroke="currentColor" strokeWidth="1.8" />
                <path d="m10 22 8-12h8l8 12H17l-5-8m9-4-4-5h8l4 5m-2-8 4-4 5 2-2 5m-8 5 8 3m-7 2 4-7h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="principle-hint">Swipe to explore</span>
        </div>
      </div>
    </section>
  );
}
