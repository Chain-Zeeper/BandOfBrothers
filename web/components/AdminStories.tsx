"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { StoryPost } from "@/types/story";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
async function request<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${api}${route}`, { ...init, credentials: "include", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Could not save story.");
  return result as T;
}
const emptyStory = (): Partial<StoryPost> => ({ title: "", slug: "", excerpt: "", body: "", category: "Rides", location: "", author: "Band of Brothers MC", coverAlt: "", status: "draft" });

export default function AdminStories() {
  const [stories, setStories] = useState<StoryPost[]>([]);
  const [editing, setEditing] = useState<StoryPost | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Loading stories…");
  useEffect(() => { void request<StoryPost[]>("/api/admin/stories").then((rows) => { setStories(rows); setStatus(""); }).catch((error) => setStatus(error instanceof Error ? error.message : "Could not load stories.")); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const file = data.get("cover");
    if (file instanceof File && file.size > 5 * 1024 * 1024) { setStatus("Choose a cover image up to 5 MB."); return; }
    if (creating && (!(file instanceof File) || !file.size)) { setStatus("Choose a cover image for this story."); return; }
    setBusy(true); setStatus("");
    try {
      let imageData: string | undefined;
      if (file instanceof File && file.size) imageData = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read cover image.")); reader.onerror = () => reject(new Error("Could not read cover image.")); reader.readAsDataURL(file); });
      const payload = { title: data.get("title"), slug: data.get("slug"), excerpt: data.get("excerpt"), body: data.get("body"), category: data.get("category"), location: data.get("location"), author: data.get("author"), coverAlt: data.get("coverAlt"), status: data.get("status"), imageData };
      const saved = await request<StoryPost>(creating ? "/api/admin/stories" : `/api/admin/stories/${editing?.id}`, { method: creating ? "POST" : "PUT", body: JSON.stringify(payload) });
      setStories((current) => creating ? [saved, ...current] : current.map((item) => item.id === saved.id ? saved : item)); setEditing(null); setCreating(false); setStatus(creating ? "Story saved." : "Story updated.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not save story."); }
    finally { setBusy(false); }
  }
  async function remove(story: StoryPost) {
    if (!window.confirm(`Delete “${story.title}”? This cannot be undone.`)) return;
    setBusy(true); setStatus("");
    try { await request(`/api/admin/stories/${story.id}`, { method: "DELETE" }); setStories((current) => current.filter((item) => item.id !== story.id)); setStatus("Story deleted."); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not delete story."); }
    finally { setBusy(false); }
  }
  const closeEditor = () => { if (!busy) { setEditing(null); setCreating(false); } };
  const values = editing ?? emptyStory();
  return <section className="admin-stories"><div className="admin-section-heading"><div><p>Road reports, community work and club news</p><h2>Stories</h2></div><button type="button" className="admin-primary" disabled={Boolean(editing) || creating} onClick={() => { setCreating(true); setStatus(""); }}>Write a story +</button></div>
    {status && <p className="admin-stories-status" role="status">{status}</p>}
    {(editing || creating) && <form className="admin-story-form" onSubmit={save} key={editing?.id ?? "new-story"}><div className="admin-story-form__head"><div><span>{creating ? "New post" : "Edit post"}</span><h3>{creating ? "Write a story" : editing?.title}</h3></div><button type="button" onClick={closeEditor} disabled={busy}>Close</button></div><div className="admin-story-form__grid"><label>Title<input name="title" required maxLength={160} defaultValue={values.title} /></label><label>URL slug<input name="slug" placeholder="Generated from title if blank" maxLength={100} defaultValue={values.slug} /></label><label>Category<select name="category" defaultValue={values.category}><option>Rides</option><option>Community</option><option>Club News</option><option>BRM</option></select></label><label>Location<input name="location" maxLength={120} defaultValue={values.location} placeholder="Optional" /></label><label>Byline<input name="author" required maxLength={100} defaultValue={values.author} /></label><label>Publishing<select name="status" defaultValue={values.status}><option value="draft">Save as draft</option><option value="published">Publish story</option></select></label><label className="admin-story-form__wide">Short excerpt<textarea name="excerpt" required maxLength={360} rows={2} defaultValue={values.excerpt} /></label><label className="admin-story-form__wide">Story body<textarea name="body" required maxLength={30000} rows={14} defaultValue={values.body} placeholder="Separate paragraphs with a blank line." /></label><label>Cover photo {creating ? "(required)" : "(optional replacement)"}<input name="cover" type="file" accept="image/png,image/jpeg,image/webp" required={creating} /></label><label>Cover photo description<input name="coverAlt" required maxLength={200} defaultValue={values.coverAlt} placeholder="Describe the photo for screen readers" /></label></div>{editing?.coverImage && <img className="admin-story-preview" src={editing.coverImage} alt={editing.coverAlt} />}<div className="admin-story-form__actions"><button type="button" onClick={closeEditor} disabled={busy}>Cancel</button><button className="admin-primary" disabled={busy}>{busy ? "Saving…" : "Save story"}</button></div></form>}
    {stories.length ? <div className="admin-story-list">{stories.map((story) => <article key={story.id}><img src={story.coverImage} alt="" /><div><span>{story.status} · {story.category}{story.location ? ` · ${story.location}` : ""}</span><h3>{story.title}</h3><p>{story.excerpt}</p></div><div className="admin-story-list__actions"><button type="button" onClick={() => { setCreating(false); setEditing(story); setStatus(""); }}>Edit</button><button type="button" className="admin-remove" onClick={() => void remove(story)} disabled={busy}>Delete</button></div></article>)}</div> : !status && <p className="admin-empty">No stories yet. Write the first one when you’re ready.</p>}
  </section>;
}