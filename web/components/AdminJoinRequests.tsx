"use client";

import { useEffect, useMemo, useState } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type JoinRequest = { id: string; name: string; email: string; phone: string; motorcycle: string; experience: string; reason: string; status: "pending" | "accepted" | "rejected"; at: string; emailStatus?: "pending" | "sent" | "failed" };

async function request<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${api}${route}`, { ...init, credentials: "include" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Could not update membership requests.");
  return result as T;
}

export default function AdminJoinRequests() {
  const [items, setItems] = useState<JoinRequest[]>([]);
  const [status, setStatus] = useState("Loading membership requests…");
  const [busyId, setBusyId] = useState("");
  const [page, setPage] = useState(0);

  async function load() {
    try { setItems(await request<JoinRequest[]>("/api/admin/join-requests")); setStatus(""); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not load membership requests."); }
  }
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 30_000); return () => window.clearInterval(timer); }, []);

  const sorted = useMemo(() => [...items].sort((a, b) => Number(a.status !== "pending") - Number(b.status !== "pending") || Date.parse(b.at) - Date.parse(a.at)), [items]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / 10));
  const visible = sorted.slice(page * 10, page * 10 + 10);

  async function decide(item: JoinRequest, decision: "accept" | "reject") {
    setBusyId(item.id); setStatus("");
    try {
      const result = await request<{ emailSent?: boolean }>(`/api/admin/join-requests/${item.id}/${decision}`, { method: "POST" });
      const successMessage = decision === "accept" ? (result.emailSent ? `${item.name} was added to club members and sent a welcome email.` : `${item.name} was added to club members, but the welcome email failed. Check the email settings and retry it below.`) : `${item.name}’s request was rejected.`;
      await load();
      setStatus(successMessage);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update this request."); }
    finally { setBusyId(""); }
  }
  async function resend(item: JoinRequest) {
    setBusyId(item.id); setStatus("");
    try { await request(`/api/admin/join-requests/${item.id}/resend-acceptance`, { method: "POST" }); await load(); setStatus(`Welcome email sent to ${item.name}.`); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not send the welcome email."); }
    finally { setBusyId(""); }
  }

  const pendingCount = items.filter((item) => item.status === "pending").length;
  return <section className="admin-join-requests">
    <div className="admin-section-heading"><div><p>Membership applications</p><h2>Join requests</h2></div><span>{pendingCount} awaiting review · {items.length} total</span></div>
    {status && <p className="admin-join-status" role="status" aria-live="polite">{status}</p>}
    {!items.length && !status ? <p className="admin-empty">No membership requests received yet.</p> : <div className="admin-join-list">{visible.map((item) => <article key={item.id} className={`admin-join-card is-${item.status}`}>
      <header><div><span>{item.status === "pending" ? "Needs review" : item.status}</span><h3>{item.name}</h3></div><time>{new Date(item.at).toLocaleString()}</time></header>
      <div className="admin-join-details"><p><span>Email</span><a href={`mailto:${item.email}`}>{item.email}</a></p><p><span>Phone</span><a href={`tel:${item.phone}`}>{item.phone}</a></p><p><span>Motorcycle</span><b>{item.motorcycle}</b></p><p><span>Riding experience</span><b>{item.experience}</b></p><p className="admin-join-reason"><span>Why they want to join</span><b>{item.reason}</b></p></div>
      {item.status === "pending" ? <div className="admin-join-actions"><button type="button" disabled={Boolean(busyId)} onClick={() => void decide(item, "accept")}>{busyId === item.id ? "Working…" : "Accept & add member"}</button><button type="button" disabled={Boolean(busyId)} onClick={() => void decide(item, "reject")}>Reject request</button></div> : item.status === "accepted" && item.emailStatus !== "sent" ? <div className="admin-join-actions"><span>Member added · email not sent</span><button type="button" disabled={Boolean(busyId)} onClick={() => void resend(item)}>{busyId === item.id ? "Sending…" : "Retry welcome email"}</button></div> : null}
    </article>)}</div>}
    {pageCount > 1 && <nav className="admin-pagination" aria-label="Join request pages"><button type="button" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><span>Page {page + 1} of {pageCount}</span><button type="button" disabled={page >= pageCount - 1} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next</button></nav>}
  </section>;
}
