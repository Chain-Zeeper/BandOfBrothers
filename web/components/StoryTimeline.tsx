"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Story = [string, string, string];

export default function StoryTimeline({ items }: { items: Story[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [rideProgress, setRideProgress] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = list.getBoundingClientRect();
        const travel = Math.max(1, rect.height - 48);
        const progress = Math.max(0, Math.min(1, (window.innerHeight * 0.52 - rect.top - 24) / travel));
        setRideProgress(progress);
      });
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => Math.abs(a.boundingClientRect.top - window.innerHeight * 0.45) - Math.abs(b.boundingClientRect.top - window.innerHeight * 0.45))[0];
      if (visible) setActive(Number((visible.target as HTMLElement).dataset.storyIndex));
    }, { rootMargin: "-25% 0px -45% 0px", threshold: 0 });
    list.querySelectorAll("[data-story-index]").forEach((item) => observer.observe(item));

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      observer.disconnect();
    };
  }, []);

  return (
    <ol ref={listRef} className="story-timeline relative max-w-4xl">
      <span className="story-ride-line" aria-hidden="true" />
      <span className="story-ride-progress" style={{ transform: `scaleY(${rideProgress})` }} aria-hidden="true" />
      <span className="story-rider" style={{ top: `${24 + Math.max(0, (listRef.current?.clientHeight ?? 48) - 48) * rideProgress}px` }} aria-hidden="true">🏍️</span>
      {items.map(([title, text, image], i) => (
        <li key={title} data-story-index={i} className={`story-item relative z-[1] flex gap-6 pb-10 ${active === i ? "is-active" : ""}`}>
          <span className="story-marker z-10 grid size-12 shrink-0 place-items-center rounded-full border border-stone bg-coal font-display text-xl">0{i + 1}</span>
          <div className="min-w-0">
            <h3 className="story-title mb-3 font-display text-3xl">{title}</h3>
            <div className="flex flex-col gap-6 sm:flex-row">
              <Image src={image} alt={`${title} group photo`} width={800} height={600} sizes="208px" className="story-image aspect-[4/3] w-52 shrink-0 self-start rounded object-cover" />
              <p className="text-sm leading-6 text-stone">{text}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
