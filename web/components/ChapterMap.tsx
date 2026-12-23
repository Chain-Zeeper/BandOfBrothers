"use client";

import { useState } from "react";
import BikeIcon from "@/components/BikeIcon";

const chapterLeads = [
  { region: "East", chapter: "East Chapter", name: "Apala", clubRole: "Member" },
  { region: "West", chapter: "West Chapter", name: "Sonam Tshering", clubRole: "Club Chief" },
  { region: "Central", chapter: "Central Chapter", name: "Rigzin", clubRole: "Member" },
  { region: "South", chapter: "South Chapter", name: "Junior", clubRole: "Member" },
];
const positions = [
  { left: "72%", top: "55%" },
  { left: "31%", top: "45%" },
  { left: "50%", top: "56%" },
  { left: "50%", top: "79%" },
];

export default function ChapterMap() {
  const [active, setActive] = useState(0);
  const selected = chapterLeads[active];
  const chooseChapter = (index: number) => {
    setActive(index);
    document.querySelectorAll<HTMLElement>(".chapter-card").forEach((card, cardIndex) => {
      card.classList.toggle("is-highlighted", cardIndex === index);
    });
    document.getElementById(`chapter-card-${index}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <>
      <div className="chapter-map" aria-label="Chapter locations across Bhutan">
        <div className="chapter-map__heading"><span>Across Bhutan</span><strong>Four chapters, one road</strong></div>
        <img className="chapter-map-image" src="/bhutan-map-source.svg" alt="Map outline of Bhutan" />
        <svg className="chapter-map__roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path vectorEffect="non-scaling-stroke" d="M31 45Q40 58 50 56T72 55M50 56Q46 68 50 79" /></svg>
        <span className="chapter-map__rider" style={positions[active]} aria-hidden="true"><BikeIcon /></span>
        <div className="chapter-map__pins">
          {chapterLeads.map((lead, index) => (
            <button key={lead.region} type="button" className={`chapter-map__pin ${active === index ? "is-active" : ""}`} style={positions[index]} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={() => chooseChapter(index)} aria-pressed={active === index} aria-label={`${lead.region} chapter, led by ${lead.name}`}>
              <i aria-hidden="true" />{lead.region}
            </button>
          ))}
        </div>
        <span className="chapter-map__country">BHUTAN</span>
        <a className="chapter-map__credit" href="https://commons.wikimedia.org/wiki/File:Bhutan_blank_map.svg" target="_blank" rel="noreferrer">Map outline: Wikimedia Commons</a>
      </div>
      <div className="chapter-map-info" aria-live="polite" aria-atomic="true">
        <div><span>{selected.region} Chapter</span><h3>{selected.chapter}</h3></div>
        <div><span>Chapter head</span><strong>{selected.name}</strong></div>
        <div><span>Club role</span><strong>{selected.clubRole}</strong></div>
      </div>
    </>
  );
}
