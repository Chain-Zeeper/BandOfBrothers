import Link from "next/link";
import { ensureApiInitialized } from "@/lib/server/api/runtime";
import { getPublishedStories } from "@/lib/server/api/store";
import { sized } from "@/lib/images";
import type { StoryPost } from "@/types/story";

export const dynamic = "force-dynamic";
async function getStories(): Promise<StoryPost[]> {
  try { await ensureApiInitialized(); return await getPublishedStories(); }
  catch { return []; }
}
export default async function StoriesPage() {
  const stories = await getStories();
  return <main className="stories-page">
    <section className="stories-wrap stories-intro"><p className="stories-eyebrow">From the brotherhood</p><h1 className="stories-title">Stories from<br />the road.</h1><p>Ride reports, club news and moments of community from Band of Brothers MC Bhutan.</p></section>
    <section className="stories-wrap stories-list" aria-label="Published stories">
      {stories.length ? <div className="stories-grid">{stories.map((story, i) => <article className="stories-card" key={story.id}><Link href={`/stories/${story.slug}`} className="stories-card__image"><img src={sized(story.coverImage, 800)} width={800} height={552} loading={i < 2 ? "eager" : "lazy"} alt={story.coverAlt} /></Link><div className="stories-card__copy"><span>{story.category}{story.location ? ` · ${story.location}` : ""}</span><h2><Link href={`/stories/${story.slug}`}>{story.title}</Link></h2><p>{story.excerpt}</p><Link href={`/stories/${story.slug}`} className="stories-read-link">Read story <span aria-hidden="true">↗</span></Link></div></article>)}</div> : <p className="stories-empty">New stories from the road are coming soon.</p>}
    </section>
  </main>;
}
