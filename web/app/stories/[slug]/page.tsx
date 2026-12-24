import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureApiInitialized } from "@/lib/server/api/runtime";
import { getPublishedStory } from "@/lib/server/api/store";
import StoryPostImages from "@/components/StoryPostImages";
import type { StoryPost } from "@/types/story";

export const dynamic = "force-dynamic";
export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let story: StoryPost | null = null;
  try { await ensureApiInitialized(); story = await getPublishedStory(slug); }
  catch { story = null; }
  if (!story) notFound();
  const date = story.publishedAt ? new Date(story.publishedAt).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric" }) : "";
  return <main className="story-page"><article className="story-article"><Link href="/stories" className="story-back">← All stories</Link><header><p className="stories-eyebrow">{story.category}{story.location ? ` · ${story.location}` : ""}</p><h1>{story.title}</h1><p className="story-article__meta">{date}{date && story.author ? " · " : ""}{story.author}</p><p className="story-article__excerpt">{story.excerpt}</p></header><StoryPostImages className="story-article__cover" coverImage={story.coverImage} coverAlt={story.coverAlt} category={story.category} width={1400} loading="eager" /><div className="story-article__body">{story.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}</div></article></main>;
}
