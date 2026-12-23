"use client";

import { useEffect, useMemo, useState } from "react";

const api = "";
type JoinRequest = { id: string; name: string; email: string; phone: string; motorcycle: string; experience: string; bloodGroup: string; reason: string; image?: string; status: "pending"; at: string };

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
  const [selectedPage, setPage] = useState(0);
  const [pendingReject, setPendingReject] = useState<JoinRequest | null>(null);

  async function load() {
    try { setItems(await request<JoinRequest[]>("/api/admin/join-requests")); setStatus(""); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not load membership requests."); }
  }
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 30_000); return () => window.clearInterval(timer); }, []);

  const sorted = useMemo(() => [...items].sort((a, b) => Number(a.status !== "pending") - Number(b.status !== "pending") || Date.parse(b.at) - Date.parse(a.at)), [items]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / 10));
  const page = Math.min(selectedPage, pageCount - 1);
  const visible = sorted.slice(page * 10, page * 10 + 10);

  async function decide(item: JoinRequest, decision: "accept" | "reject") {
    setBusyId(item.id); setStatus("");
    try {
      const result = await request<{ emailSent?: boolean; emailError?: string }>(`/api/admin/join-requests/${item.id}/${decision}`, { method: "POST" });
      const successMessage = decision === "accept" ? (result.emailSent ? `${item.name} was added to club members and sent a welcome email.` : `${item.name} was added to club members. Welcome email failed: ${result.emailError ?? "check the API email settings."}`) : `${item.name}’s request was rejected and deleted.`;
      await load();
      setStatus(successMessage);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update this request."); }
    finally { setBusyId(""); setPendingReject(null); }
  }
  return <section className="admin-join-requests">
    <div className="admin-section-heading"><div><p>Membership applications</p><h2>Join requests</h2></div><span>{items.length} awaiting review</span></div>
    {status && <p className="admin-join-status" role="status" aria-live="polite">{status}</p>}
    {!items.length && !status ? <p className="admin-empty">No membership requests awaiting review.</p> : <div className="admin-join-list">{visible.map((item) => <article key={item.id} className="admin-join-card is-pending">
      <header><div><span>Needs review</span><h3>{item.name}</h3></div><time>{new Date(item.at).toLocaleString()}</time></header>
      <div className="admin-join-details"><p><span>Email</span><a href={`mailto:${item.email}`}>{item.email}</a></p><p><span>Phone</span><a href={`tel:${item.phone}`}>{item.phone}</a></p><p><span>Motorcycle</span><b>{item.motorcycle}</b></p><p><span>Riding experience</span><b>{item.experience}</b></p><p><span>Blood group</span><b>{item.bloodGroup}</b></p>{item.image && <p><span>Profile photo</span><img className="admin-join-photo" src={item.image} alt={`${item.name} profile`} /></p>}<p className="admin-join-reason"><span>Why they want to join</span><b>{item.reason}</b></p></div>
      <div className="admin-join-actions"><button type="button" disabled={Boolean(busyId)} onClick={() => void decide(item, "accept")}>{busyId === item.id ? "Working…" : "Accept & add member"}</button><button type="button" disabled={Boolean(busyId)} onClick={() => setPendingReject(item)}>Reject &amp; delete</button></div>
    </article>)}</div>}
    {pageCount > 1 && <nav className="admin-pagination" aria-label="Join request pages"><button type="button" disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>Previous</button><span>Page {page + 1} of {pageCount}</span><button type="button" disabled={page >= pageCount - 1} onClick={() => setPage(Math.min(pageCount - 1, page + 1))}>Next</button></nav>}
    {pendingReject && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setPendingReject(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="join-reject-title" aria-describedby="join-reject-description"><span>Join request</span><h2 id="join-reject-title">Reject and delete?</h2><p id="join-reject-description">{pendingReject.name}’s request and photo will be permanently deleted. No email is sent, and they can apply again.</p><div><button type="button" autoFocus onClick={() => setPendingReject(null)} disabled={Boolean(busyId)}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void decide(pendingReject, "reject")} disabled={Boolean(busyId)}>{busyId ? "Deleting…" : "Reject & delete"}</button></div></section></div>}
  </section>;
}
