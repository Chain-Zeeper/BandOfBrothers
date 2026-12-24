import Link from "next/link";
import { ensureApiInitialized } from "@/lib/server/api/runtime";
import { getPublishedStories } from "@/lib/server/api/store";
import StoryPostImages from "@/components/StoryPostImages";
import type { StoryPost } from "@/types/story";

export default async function LatestStories() {
  let stories: StoryPost[] = [];
  try { await ensureApiInitialized(); stories = await getPublishedStories(); }
  catch { stories = []; }
  if (!stories.length) return null;
  return <section className="latest-stories"><div className="latest-stories__head"><div><p>From the brotherhood</p><h2>Latest stories.</h2></div><Link href="/stories">All stories <span aria-hidden="true">↗</span></Link></div><div className="latest-stories__grid">{stories.slice(0, 3).map((story) => <article key={story.id}><Link href={`/stories/${story.slug}`} className={`latest-stories__image${story.category.toLowerCase() === "brm" ? " latest-stories__image--brm" : ""}`}><StoryPostImages coverImage={story.coverImage} coverAlt={story.coverAlt} category={story.category} loading="lazy" /></Link><span>{story.category}{story.location ? ` · ${story.location}` : ""}</span><h3><Link href={`/stories/${story.slug}`}>{story.title}</Link></h3><p>{story.excerpt}</p></article>)}</div></section>;
}
