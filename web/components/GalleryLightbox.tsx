"use client";

import { useEffect, useRef } from "react";
import type { GalleryItem } from "@/components/GalleryBrowser";
import { sized } from "@/lib/images";

export default function GalleryLightbox({ photos, index, onChange, onClose }: { photos: GalleryItem[]; index: number; onChange: (index: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const photo = photos[index];
  const go = (step: number) => onChange((index + step + photos.length) % photos.length);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      element?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label="Photo viewer"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={(event) => { if (event.key === "ArrowRight") go(1); if (event.key === "ArrowLeft") go(-1); }}
      onTouchStart={(event) => { swipeStart.current = event.touches.length === 1 ? event.touches[0].clientX : null; }}
      onTouchEnd={(event) => {
        if (swipeStart.current === null) return;
        const moved = event.changedTouches[0].clientX - swipeStart.current;
        swipeStart.current = null;
        if (Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
      }}
    >
      <figure key={photo.id ?? index}>
        <img src={photo.image && sized(photo.image, 1600)} alt={photo.imageLabel} />
        <figcaption><span>{photo.category} · {index + 1} / {photos.length}</span><strong>{photo.title}</strong><p>{photo.description}</p></figcaption>
      </figure>
      <button type="button" className="lightbox__close" onClick={onClose} aria-label="Close photo viewer">×</button>
      {photos.length > 1 && <>
        <button type="button" className="lightbox__prev" onClick={() => go(-1)} aria-label="Previous photo">←</button>
        <button type="button" className="lightbox__next" onClick={() => go(1)} aria-label="Next photo">→</button>
      </>}
    </dialog>
  );
}
