import Link from "next/link";
import type { StoryPost } from "@/types/story";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export default async function LatestStories() {
  let stories: StoryPost[] = [];
  try { const response = await fetch(`${api}/api/public/stories`, { cache: "no-store" }); if (response.ok) stories = await response.json(); }
  catch { stories = []; }
  if (!stories.length) return null;
  return <section className="latest-stories"><div className="latest-stories__head"><div><p>From the brotherhood</p><h2>Latest stories.</h2></div><Link href="/stories">All stories <span aria-hidden="true">↗</span></Link></div><div className="latest-stories__grid">{stories.slice(0, 3).map((story) => <article key={story.id}><Link href={`/stories/${story.slug}`} className="latest-stories__image"><img src={story.coverImage} alt={story.coverAlt} /></Link><span>{story.category}{story.location ? ` · ${story.location}` : ""}</span><h3><Link href={`/stories/${story.slug}`}>{story.title}</Link></h3><p>{story.excerpt}</p></article>)}</div></section>;
}