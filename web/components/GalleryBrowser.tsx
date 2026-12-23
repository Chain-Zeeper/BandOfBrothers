"use client";

import { useEffect, useMemo, useState } from "react";
import ImagePlaceholder from "@/components/ImagePlaceholder";
import GalleryLightbox from "@/components/GalleryLightbox";
import { sized } from "@/lib/images";

export type GalleryCategory = string;
export type GalleryItem = { id?: string; title: string; description: string; category: GalleryCategory; imageLabel: string; ratio: string; image?: string };
export type GalleryUploads = { items: GalleryItem[]; overrides: GalleryItem[]; hiddenIds: string[]; categories: string[] };
const defaultCategories = ["All", "Club", "Rides", "Community", "BRM"];
const pageSize = 9;
const withDefaults = (rows: string[]) => ["All", ...new Set([...defaultCategories.slice(1), ...rows])];
const Arrow = () => <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-3.5"><path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function GalleryBrowser({ items, uploads, extraItems = [], loadPublicUploads = true, hiddenIds = [], overrides = [], onDelete, onEdit }: { items: GalleryItem[]; uploads?: GalleryUploads; extraItems?: GalleryItem[]; loadPublicUploads?: boolean; hiddenIds?: string[]; overrides?: GalleryItem[]; onDelete?: (item: GalleryItem) => void; onEdit?: (item: GalleryItem) => void }) {
  const [category, setCategory] = useState("All");
  const [categoryOptions, setCategoryOptions] = useState(uploads ? withDefaults(uploads.categories) : defaultCategories);
  const [page, setPage] = useState(0);
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const [uploadedItems, setUploadedItems] = useState<GalleryItem[]>(uploads?.items ?? []);
  const [remoteHiddenIds, setRemoteHiddenIds] = useState<string[]>(uploads?.hiddenIds ?? []);
  const [remoteOverrides, setRemoteOverrides] = useState<GalleryItem[]>(uploads?.overrides ?? []);
  useEffect(() => {
    if (uploads) return;
    const api = "";
    fetch(`${api}/api/public/categories`).then((response) => response.ok ? response.json() : []).then((rows) => {
      if (Array.isArray(rows)) setCategoryOptions(withDefaults(rows.filter((row): row is string => typeof row === "string")));
    }).catch(() => undefined);
  }, [uploads]);
  useEffect(() => {
    if (uploads || !loadPublicUploads) return;
    const api = "";
    fetch(`${api}/api/public/gallery`).then((response) => response.ok ? response.json() : { items: [], hiddenIds: [] }).then((result) => {
      if (Array.isArray(result.items)) setUploadedItems(result.items.map((row: { id: string; title: string; description: string; category: GalleryCategory; image: string; ratio: string }) => ({ ...row, imageLabel: row.title })));
      if (Array.isArray(result.hiddenIds)) setRemoteHiddenIds(result.hiddenIds);
      if (Array.isArray(result.overrides)) setRemoteOverrides(result.overrides.map((row: GalleryItem) => ({ ...row, imageLabel: row.title })));
    }).catch(() => undefined);
  }, [uploads, loadPublicUploads]);
  const hidden = useMemo(() => new Set([...hiddenIds, ...remoteHiddenIds]), [hiddenIds, remoteHiddenIds]);
  const allItems = useMemo(() => { const edits = new Map<string, GalleryItem>(); [...remoteOverrides, ...overrides].forEach((item) => { if (item.id) edits.set(item.id, item); }); return [...items.map((item) => edits.get(item.id ?? "") ?? item), ...extraItems, ...uploadedItems].filter((item) => !item.id || !hidden.has(item.id)); }, [items, extraItems, uploadedItems, hidden, overrides, remoteOverrides]);
  const filtered = useMemo(() => category === "All" ? allItems : allItems.filter((item) => item.category === category), [category, allItems]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const photos = useMemo(() => filtered.filter((item) => item.image), [filtered]);
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const chooseCategory = (next: string) => {
    setCategory(next);
    setPage(0);
  };

  return (
    <>
      <div className="gallery-filters" role="group" aria-label="Filter gallery by category">
        {categoryOptions.map((item) => <button key={item} type="button" className={category === item ? "is-active" : ""} aria-pressed={category === item} onClick={() => chooseCategory(item)}>{item}</button>)}
      </div>
      <div className="gallery-masonry" aria-live="polite">
        {visible.map((item, index) => (
          <article key={`${item.title}-${index}`} className="gallery-card" data-reveal>
            {item.image ? <button type="button" className="gallery-card__open" onClick={() => setOpenPhoto(photos.indexOf(item))} aria-label={`View photo: ${item.title}`}><img src={sized(item.image, 800)} loading={index < 2 ? "eager" : "lazy"} decoding="async" alt={item.imageLabel} className="gallery-card__image gallery-card__photo" style={{ aspectRatio: item.ratio }} /></button> : <ImagePlaceholder label={item.imageLabel} className="gallery-card__image" style={{ aspectRatio: item.ratio }} />}
            <div className="gallery-card__copy">
              <span className="gallery-card__category">{item.category}</span>
              <h2>{item.title} <Arrow /></h2>
              <p>{item.description}</p>
              {onEdit && item.id && <div className="gallery-card__admin-actions"><button type="button" onClick={() => onEdit(item)}>Update post</button>{onDelete && <button type="button" onClick={() => onDelete(item)}>Remove post</button>}</div>}
            </div>
          </article>
        ))}
      </div>
      {pageCount > 1 && <nav className="gallery-pagination" aria-label="Gallery pages">
        <span>{String(page + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}</span>
        <div>
          <button type="button" disabled={page === 0} onClick={() => setPage((n) => Math.max(0, n - 1))} aria-label="Previous gallery page">←</button>
          {Array.from({ length: pageCount }, (_, index) => <button type="button" key={index} className={page === index ? "is-current" : ""} aria-current={page === index ? "page" : undefined} onClick={() => setPage(index)}>{String(index + 1).padStart(2, "0")}</button>)}
          <button type="button" disabled={page === pageCount - 1} onClick={() => setPage((n) => Math.min(pageCount - 1, n + 1))} aria-label="Next gallery page">→</button>
        </div>
      </nav>}
      {openPhoto !== null && photos[openPhoto] && <GalleryLightbox photos={photos} index={openPhoto} onChange={setOpenPhoto} onClose={() => setOpenPhoto(null)} />}
      {filtered.length === 0 && <p className="gallery-empty">No moments in this category yet.</p>}
    </>
  );
}
