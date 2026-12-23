"use client";

import { useEffect, useState, type FormEvent } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type Audience = "brm" | "members" | "both";
type RecipientCounts = Record<Audience, number>;
type PendingAnnouncement = { audience: Audience; subject: string; message: string; recipientCount: number; form: HTMLFormElement };

async function request<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${api}${route}`, { ...init, credentials: "include", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Could not complete the announcement.");
  return result as T;
}

export default function AdminAnnouncements() {
  const [counts, setCounts] = useState<RecipientCounts>({ brm: 0, members: 0, both: 0 });
  const [audience, setAudience] = useState<Audience>("brm");
  const [status, setStatus] = useState("Loading recipient counts...");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingAnnouncement | null>(null);

  useEffect(() => {
    void request<RecipientCounts>("/api/admin/announcement-recipients").then((result) => { setCounts(result); setStatus(""); }).catch((error) => setStatus(error instanceof Error ? error.message : "Could not load recipients."));
  }, []);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const subject = String(data.get("subject") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const recipientCount = counts[audience];
    if (!recipientCount) { setStatus("There are no saved email addresses in this group."); return; }
    setPending({ audience, subject, message, recipientCount, form });
  }

  async function confirmSend() {
    if (!pending) return;
    const announcement = pending;
    setBusy(true); setStatus("Sending announcement emails...");
    try {
      const result = await request<{ sent: number; failed: number; recipientCount: number }>("/api/admin/announcements", { method: "POST", body: JSON.stringify({ audience: announcement.audience, subject: announcement.subject, message: announcement.message }) });
      setStatus(`Announcement sent to ${result.sent} of ${result.recipientCount} recipients.${result.failed ? ` ${result.failed} email${result.failed === 1 ? "" : "s"} failed.` : ""}`);
      if (result.sent) announcement.form.reset();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not send announcement."); }
    finally { setBusy(false); setPending(null); }
  }

  const audienceLabel = pending?.audience === "brm" ? "BRM registrants" : pending?.audience === "members" ? "members with email" : "BRM registrants and members";

  return <section className="admin-announcements">
    <div className="admin-section-heading"><div><p>Send event updates to registered contacts</p><h2>Announcements</h2></div></div>
    <p className="admin-helper">Each recipient receives an individual email. Addresses are not shown to other recipients. Add member emails in Members; BRM addresses come from submitted registrations.</p>
    <div className="announcement-recipient-counts" aria-label="Recipient totals"><p><span>BRM registrants</span><strong>{counts.brm}</strong></p><p><span>Members with email</span><strong>{counts.members}</strong></p><p><span>Unique recipients</span><strong>{counts.both}</strong></p></div>
    {status && <p className="admin-console__status" role="status" aria-live="polite">{status}</p>}
    <form className="admin-announcement-form" onSubmit={send}>
      <label>Send to<select value={audience} onChange={(event) => setAudience(event.target.value as Audience)}><option value="brm">BRM registrants ({counts.brm})</option><option value="members">Members with an email ({counts.members})</option><option value="both">Both groups ({counts.both} unique)</option></select></label>
      <label>Subject<input name="subject" required maxLength={160} /></label>
      <label>Message<textarea name="message" required maxLength={10000} rows={12} placeholder="Write your announcement..." /></label>
      <button className="admin-primary" disabled={busy || !counts[audience]}>{busy ? "Sending..." : `Send announcement to ${counts[audience]}`}</button>
    </form>
    {pending && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPending(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="announcement-confirm-title" aria-describedby="announcement-confirm-description"><span>Announcement</span><h2 id="announcement-confirm-title">Send this message?</h2><p id="announcement-confirm-description">This will email {pending.recipientCount} {audienceLabel}.</p><p className="announcement-confirm-subject"><b>Subject:</b> {pending.subject}</p><p className="announcement-confirm-message">{pending.message}</p><div><button type="button" onClick={() => setPending(null)} disabled={busy}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmSend()} disabled={busy}>{busy ? "Sending…" : "Send announcement"}</button></div></section></div>}
  </section>;
}
