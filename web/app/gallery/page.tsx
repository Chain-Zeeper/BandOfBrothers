import GalleryBrowser, { type GalleryItem, type GalleryUploads } from "@/components/GalleryBrowser";
import items from "@/data/galleryItems";
import { ensureApiInitialized } from "@/lib/server/api/runtime";
import { defaultGalleryCategories, readJson, type AdminGalleryItem } from "@/lib/server/api/store";

export const dynamic = "force-dynamic";

const toItem = ({ id, title, description, category, image, ratio }: AdminGalleryItem): GalleryItem => ({ id, title, description, category, image, ratio, imageLabel: title });

// Loaded with the page so the photos do not rearrange after it appears.
async function getUploads(): Promise<GalleryUploads | undefined> {
  try {
    await ensureApiInitialized();
    const [uploaded, overrides, hiddenIds, categories] = await Promise.all([
      readJson<AdminGalleryItem[]>("gallery.json", []),
      readJson<AdminGalleryItem[]>("gallery-overrides.json", []),
      readJson<string[]>("hidden-gallery.json", []),
      readJson<string[]>("gallery-categories.json", defaultGalleryCategories),
    ]);
    return { items: uploaded.map(toItem), overrides: overrides.map(toItem), hiddenIds, categories };
  } catch { return undefined; }
}

export default async function GalleryPage() {
  const uploads = await getUploads();
  return (
    <main className="gallery-page">
      <section className="gallery-wide">
        <p className="gallery-eyebrow">Moments from the road</p>
        <h1 className="gallery-heading">The journey, in pictures.</h1>
        <p className="gallery-lead">Meet the people behind the brotherhood. Real photographs from our rides, gatherings and moments with the community.</p>
        <GalleryBrowser items={items} uploads={uploads} />
      </section>
    </main>
  );
}
