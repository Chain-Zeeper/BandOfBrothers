"use client";

import { useEffect, useState } from "react";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import { sized } from "@/lib/images";

type Leader = [role: string, name: string, description: string];
type LeaderRecord = { role: string; name: string; description: string; image?: string };
export default function LeadershipGrid({ leaders }: { leaders: Leader[] }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(6);
  const [currentLeaders, setCurrentLeaders] = useState<LeaderRecord[]>(leaders.map(([role, name, description]) => ({ role, name, description })));

  useEffect(() => {
    const api = "";
    fetch(`${api}/api/public/members`).then((response) => response.ok ? response.json() : []).then((rows) => {
      if (Array.isArray(rows) && rows.length) setCurrentLeaders(rows.map((row: LeaderRecord) => ({ role: row.role, name: row.name, description: row.description, image: row.image })));
    }).catch(() => undefined);
    const updatePageSize = () => {
      setPageSize(window.innerWidth <= 560 ? 2 : window.innerWidth <= 800 ? 4 : 6);
      setPage(0);
    };
    updatePageSize();
    window.addEventListener("resize", updatePageSize);
    return () => window.removeEventListener("resize", updatePageSize);
  }, []);

  const pageCount = Math.max(1, Math.ceil(currentLeaders.length / pageSize));
  const visible = currentLeaders.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <>
      <div className="leadership-grid">
        {visible.map(({ role, name, description, image }) => (
          <article key={`${role}-${name}`} className="leader-card">
            {image ? <img src={sized(image, 500)} width={200} height={250} loading="lazy" decoding="async" alt={`Portrait of ${name}`} className="leader-photo leader-photo-image" /> : <ImagePlaceholder label={`Portrait: ${name}`} className="leader-photo" />}
            <h3>{role}</h3>
            <p className="leader-name">{name}</p>
            <p className="leader-description">{description}</p>
          </article>
        ))}
      </div>
      {pageCount > 1 && (
        <nav className="leadership-pagination" aria-label="Leadership members pages">
          <span className="leadership-pagination__count">Page {String(page + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}</span>
          <div className="leadership-pagination__buttons">
            <button type="button" onClick={() => setPage((current) => Math.max(0, current - 1))} disabled={page === 0} aria-label="Previous members page">←</button>
            {Array.from({ length: pageCount }, (_, index) => (
              <button key={index} type="button" onClick={() => setPage(index)} aria-current={page === index ? "page" : undefined} aria-label={`Members page ${index + 1}`} className={page === index ? "is-current" : ""}>{String(index + 1).padStart(2, "0")}</button>
            ))}
            <button type="button" onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))} disabled={page === pageCount - 1} aria-label="Next members page">→</button>
          </div>
        </nav>
      )}
    </>
  );
}
