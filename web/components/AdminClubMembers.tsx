"use client";

import { useEffect, useState } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type ClubMember = { id: string; name: string; email: string; phone: string; motorcycle: string; experience: string; joinedAt: string };

export default function AdminClubMembers() {
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [status, setStatus] = useState("");
  useEffect(() => {
    fetch(`${api}/api/admin/club-members`, { credentials: "include" })
      .then(async (response) => { const result = await response.json().catch(() => []); if (!response.ok) throw new Error(result.error ?? "Could not load club members."); return result as ClubMember[]; })
      .then(setMembers)
      .catch((error) => setStatus(error instanceof Error ? error.message : "Could not load club members."));
  }, []);
  return <section className="admin-club-members"><div className="admin-section-heading"><div><p>Approved membership</p><h2>Club members</h2></div><span>{members.length} members</span></div>
    {status && <p className="admin-join-status" role="status">{status}</p>}
    {!status && !members.length ? <p className="admin-empty">Accepted applicants will appear here.</p> : <div className="admin-club-member-list">{[...members].sort((a, b) => Date.parse(b.joinedAt) - Date.parse(a.joinedAt)).map((member) => <article key={member.id}><div><h3>{member.name}</h3><span>Joined {new Date(member.joinedAt).toLocaleDateString()}</span></div><p>{member.email} · {member.phone}</p><p>{member.motorcycle} · {member.experience}</p></article>)}</div>}
  </section>;
}
