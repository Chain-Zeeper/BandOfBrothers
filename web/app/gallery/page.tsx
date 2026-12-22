import GalleryBrowser from "@/components/GalleryBrowser";
import items from "@/data/galleryItems";

export default function GalleryPage() {
  return (
    <main className="gallery-page">
      <section className="gallery-wide">
        <p className="gallery-eyebrow">Moments from the road</p>
        <h1 className="gallery-heading">The journey, in pictures.</h1>
        <p className="gallery-lead">Meet the people behind the brotherhood. Real photographs from our rides, gatherings and moments with the community.</p>
        <GalleryBrowser items={items} />
      </section>
    </main>
  );
}
