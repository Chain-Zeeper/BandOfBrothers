"use client";

import { useEffect, useState } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type ClubMember = { id: string; name: string; email: string; phone: string; motorcycle: string; experience: string; bloodGroup?: string; image?: string; joinedAt: string; welcomeEmailStatus?: "pending" | "sent" | "failed" };

export default function AdminClubMembers() {
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState("");
  const [pendingDelete, setPendingDelete] = useState<ClubMember | null>(null);
  async function load() {
    try {
      const response = await fetch(`${api}/api/admin/club-members`, { credentials: "include" });
      const result = await response.json().catch(() => []);
      if (!response.ok) throw new Error(result.error ?? "Could not load club members.");
      setMembers(result as ClubMember[]); setStatus("");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not load club members."); }
  }
  useEffect(() => { void load(); }, []);
  async function remove(member: ClubMember) {
    setPendingDelete(member);
  }
  async function confirmRemove() {
    const member = pendingDelete;
    if (!member) return;
    setBusyId(member.id); setStatus("");
    try {
      const response = await fetch(`${api}/api/admin/club-members/${member.id}`, { method: "DELETE", credentials: "include" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not delete this member.");
      setPendingDelete(null); await load(); setStatus(`${member.name} was removed from the club member roster.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not delete this member."); }
    finally { setBusyId(""); }
  }
  async function resend(member: ClubMember) {
    setBusyId(member.id); setStatus("");
    try {
      const response = await fetch(`${api}/api/admin/club-members/${member.id}/resend-acceptance`, { method: "POST", credentials: "include" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not send the welcome email.");
      await load(); setStatus(`Welcome email sent to ${member.name}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not send the welcome email."); }
    finally { setBusyId(""); }
  }
  return <section className="admin-club-members"><div className="admin-section-heading"><div><p>Approved membership</p><h2>Club members</h2></div><span>{members.length} members</span></div>
    {status && <p className="admin-join-status" role="status">{status}</p>}
    {!status && !members.length ? <p className="admin-empty">Accepted applicants will appear here.</p> : <div className="admin-club-member-list">{[...members].sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt)).map((member) => <article key={member.id}><div className="admin-club-member-heading">{member.image ? <img src={member.image} alt={`${member.name} profile`} /> : <span className="admin-club-member-avatar" aria-hidden="true">{member.name.slice(0, 1).toUpperCase()}</span>}<div><h3>{member.name}</h3><span>Joined {new Date(member.joinedAt).toLocaleDateString()}</span></div></div><p>{member.email} · {member.phone}</p><p>{member.motorcycle} · {member.experience}</p><p>Blood group: {member.bloodGroup || "Not provided"}</p><div className="admin-club-member-actions">{member.welcomeEmailStatus !== "sent" && <><span>Welcome email {member.welcomeEmailStatus === "pending" ? "pending" : "failed"}</span><button type="button" disabled={Boolean(busyId)} onClick={() => void resend(member)}>{busyId === member.id ? "Sending…" : "Retry welcome email"}</button></>}<button type="button" className="admin-remove" disabled={Boolean(busyId)} onClick={() => void remove(member)}>{busyId === member.id ? "Working…" : "Delete member"}</button></div></article>)}</div>}
    {pendingDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setPendingDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="club-member-confirm-title" aria-describedby="club-member-confirm-description"><span>Club member</span><h2 id="club-member-confirm-title">Delete this member?</h2><p id="club-member-confirm-description">{pendingDelete.name} will be removed from the club member roster. This cannot be undone.</p><div><button type="button" onClick={() => setPendingDelete(null)} disabled={Boolean(busyId)}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmRemove()} disabled={Boolean(busyId)}>{busyId === pendingDelete.id ? "Deleting…" : "Delete member"}</button></div></section></div>}
  </section>;
}
