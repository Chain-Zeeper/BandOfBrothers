import { sized } from "@/lib/images";

type StoryPostImagesProps = {
  coverImage: string;
  coverAlt: string;
  category: string;
  width?: number;
  loading?: "eager" | "lazy";
  className?: string;
};

export default function StoryPostImages({ coverImage, coverAlt, category, width = 800, loading = "lazy", className = "" }: StoryPostImagesProps) {
  const isBrm = category.toLowerCase() === "brm";
  return (
    <div className={`story-post-images ${isBrm ? "story-post-images--brm" : ""} ${className}`}>
      <img className="story-post-images__cover" src={sized(coverImage, width)} alt={coverAlt} loading={loading} />
      {isBrm && <img className="story-post-images__location" src="/brm-location-banner.jpg" alt="Panbang Riders Meet location collage" loading="lazy" />}
    </div>
  );
}
