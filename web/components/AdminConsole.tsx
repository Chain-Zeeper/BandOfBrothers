"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import GalleryBrowser, { type GalleryItem } from "@/components/GalleryBrowser";
import galleryItems from "@/data/galleryItems";
import AdminStories from "@/components/AdminStories";
import AdminAnnouncements from "@/components/AdminAnnouncements";
import AdminJoinRequests from "@/components/AdminJoinRequests";
import AdminClubMembers from "@/components/AdminClubMembers";
import { registrationsToCsv } from "@/lib/registrationCsv";

const api = "";
type View = "overview" | "brm" | "join-requests" | "members" | "gallery" | "stories" | "announcements" | "accounts" | "messages" | "profile";
type Member = { id: string; role: string; name: string; description: string; email?: string; image?: string; imagePublicId?: string };
type Message = { id: string; name: string; email: string; message: string; read: boolean; important?: boolean; at: string };
type Gallery = { id: string; title: string; description: string; category: string; image: string; imagePublicId?: string; ratio: string; at: string };
type Registration = { id: string; name: string; email: string; phone: string; cidNumber: string; dzongkhag: string; motorcycle: string; emergencyContact: string; experience: string; bloodGroup: string; mealPreference: string; shirtSize: string; affiliation: string; pillion: string; read: boolean; at: string };
type Account = { id: string; username: string; email: string; displayName: string; at: string; primary: boolean };
type Summary = { totalMessages: number; unreadMessages: number; unreadRegistrations: number; registrations: number; pendingJoinRequests: number; members: number };

function EyeIcon({ visible }: { visible: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" />{visible && <path d="M4 4l16 16" />}</svg>;
}

async function request<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${api}${route}`, { ...init, credentials: "include", headers: { ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Could not load administration data.");
  return result as T;
}

export default function AdminConsole({ view = "overview" }: { view?: View }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Account | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberDraft, setMemberDraft] = useState<Member | null>(null);
  const [memberPage, setMemberPage] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagePage, setMessagePage] = useState(0);
  const [pendingMessageDelete, setPendingMessageDelete] = useState<Message | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [registrationPage, setRegistrationPage] = useState(0);
  const [pendingRegistrationDelete, setPendingRegistrationDelete] = useState<Registration | null>(null);
  const [gallery, setGallery] = useState<Gallery[]>([]);
  const [galleryOverrides, setGalleryOverrides] = useState<Gallery[]>([]);
  const [galleryCategories, setGalleryCategories] = useState(["Club", "Rides", "Community", "BRM"]);
  const [galleryCategory, setGalleryCategory] = useState("Club");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [hiddenGalleryIds, setHiddenGalleryIds] = useState<string[]>([]);
  const [pendingGalleryDelete, setPendingGalleryDelete] = useState<GalleryItem | null>(null);
  const [editingGallery, setEditingGallery] = useState<Gallery | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [summary, setSummary] = useState<Summary>({ totalMessages: 0, unreadMessages: 0, unreadRegistrations: 0, registrations: 0, pendingJoinRequests: 0, members: 0 });
  const [status, setStatus] = useState("Loading administration data…");
  const [busy, setBusy] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function load() {
    try {
      await request("/api/admin/session");
      const currentProfile = await request<Account>("/api/admin/me");
      setProfile(currentProfile);
      if (view === "accounts" && !currentProfile.primary) { router.replace("/admin/dashboard"); return; }
      if (view === "overview") setSummary(await request<Summary>("/api/admin/summary"));
      if (view === "brm") setRegistrations(await request<Registration[]>("/api/admin/brm-registrations"));
      if (view === "members") setMembers(await request<Member[]>("/api/admin/members"));
      if (view === "gallery") {
        const [result, nextCategories] = await Promise.all([request<{ items: Gallery[]; overrides: Gallery[]; hiddenIds: string[] }>("/api/admin/gallery"), request<string[]>("/api/admin/categories")]);
        setGallery(result.items); setGalleryOverrides(result.overrides ?? []); setHiddenGalleryIds(result.hiddenIds);
        setGalleryCategories(nextCategories);
      }
      if (view === "messages") setMessages(await request<Message[]>("/api/admin/messages"));
      if (view === "accounts") setAccounts(await request<Account[]>("/api/admin/accounts"));
      setStatus("");
    } catch (error) {
      if (error instanceof Error && error.message.includes("sign in")) router.replace("/admin");
      else setStatus(error instanceof Error ? error.message : "Could not load administration data.");
    }
  }
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [view]);

  async function logout() {
    await request("/api/admin/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/admin");
  }
  async function saveMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!memberDraft) return;
    const isNew = memberDraft.id.startsWith("draft-"); setBusy(true); setStatus("");
    try {
      const saved = await request<Member>(isNew ? "/api/admin/members" : `/api/admin/members/${memberDraft.id}`, { method: isNew ? "POST" : "PUT", body: JSON.stringify(memberDraft) });
      setMembers((current) => isNew ? [...current.filter((item) => item.id !== memberDraft.id), saved] : current.map((item) => item.id === saved.id ? saved : item));
      setMemberDraft(null); setStatus("Member profile saved.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not save member."); }
    finally { setBusy(false); }
  }
  function editMember(member: Member) { setMemberDraft({ ...member }); setStatus(""); }
  function addMember() {
    if (memberDraft) return;
    const draft = { id: `draft-${crypto.randomUUID()}`, role: "", name: "", description: "", email: "" };
    setMembers((current) => [...current, draft]); setMemberPage(Math.floor(members.length / 6)); setMemberDraft(draft);
  }
  function cancelMemberEdit() {
    if (memberDraft?.id.startsWith("draft-")) setMembers((current) => current.filter((item) => item.id !== memberDraft.id));
    if (memberDraft?.id.startsWith("draft-")) setMemberPage((page) => Math.min(page, Math.max(0, Math.ceil((members.length - 1) / 6) - 1)));
    setMemberDraft(null);
  }
  async function removeMember(member: Member) {
    if (!window.confirm(`Remove ${member.name || "this member"} from the public leadership list?`)) return;
    if (member.id.startsWith("draft-")) { setMembers((current) => current.filter((item) => item.id !== member.id)); return; }
    try {
      await request(`/api/admin/members/${member.id}`, { method: "DELETE" });
      setMembers((current) => current.filter((item) => item.id !== member.id));
      setMemberPage((page) => Math.min(page, Math.max(0, Math.ceil((members.length - 1) / 6) - 1)));
      setStatus("Member removed.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not remove member."); }
  }
  async function uploadMemberImage(id: string, file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setStatus("Choose a member image up to 5 MB."); return; }
    setBusy(true); setStatus("");
    try {
      const imageData = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image.")); reader.onerror = () => reject(new Error("Could not read image.")); reader.readAsDataURL(file); });
      const result = await request<{ image: string; imagePublicId: string }>("/api/admin/member-image", { method: "POST", body: JSON.stringify({ imageData }) });
      setMemberDraft((current) => current?.id === id ? { ...current, image: result.image, imagePublicId: result.imagePublicId } : current); setStatus("Photo uploaded. Save this member profile to publish it.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not upload member image."); }
    finally { setBusy(false); }
  }
  async function addGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const file = data.get("image");
    if (!(file instanceof File) || !file.size) { setStatus("Choose an image first."); return; }
    if (file.size > 5 * 1024 * 1024) { setStatus("Choose an image up to 5 MB."); return; }
    setBusy(true); setStatus("");
    try {
      const imageData = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image.")); reader.onerror = () => reject(new Error("Could not read image.")); reader.readAsDataURL(file); });
      await request("/api/admin/gallery", { method: "POST", body: JSON.stringify({ title: data.get("title"), description: data.get("description"), category: data.get("category"), imageData }) });
      form.reset(); setStatus("Gallery image added."); await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not add image."); }
    finally { setBusy(false); }
  }
  function editGallery(item: GalleryItem) {
    if (!item.id) return;
    setEditingGallery({ id: item.id, title: item.title, description: item.description, category: item.category, image: item.image ?? "", ratio: item.ratio, at: "" });
    setStatus("");
  }
  async function saveGallery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = editingGallery;
    if (!item) return;
    const data = new FormData(event.currentTarget);
    const file = data.get("image");
    if (file instanceof File && file.size > 5 * 1024 * 1024) { setStatus("Choose an image up to 5 MB."); return; }
    setBusy(true); setStatus("");
    try {
      let imageData: string | undefined;
      if (file instanceof File && file.size) {
        imageData = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image.")); reader.onerror = () => reject(new Error("Could not read image.")); reader.readAsDataURL(file); });
      }
      const saved = await request<Gallery>(`/api/admin/gallery/${item.id}`, { method: "PUT", body: JSON.stringify({ title: data.get("title"), description: data.get("description"), category: data.get("category"), imageData }) });
      if (saved.id.startsWith("seed-")) setGalleryOverrides((current) => current.some((row) => row.id === saved.id) ? current.map((row) => row.id === saved.id ? saved : row) : [...current, saved]); else setGallery((current) => current.map((row) => row.id === saved.id ? saved : row));
      setEditingGallery(null); setStatus("Gallery post updated.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update gallery post."); }
    finally { setBusy(false); }
  }  async function addGalleryCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const name = String(data.get("categoryName") ?? "").trim();
    setBusy(true); setStatus("");
    try {
      const result = await request<{ name: string }>("/api/admin/categories", { method: "POST", body: JSON.stringify({ name }) });
      setGalleryCategories((current) => [...current, result.name]); setGalleryCategory(result.name); setShowAddCategory(false); form.reset(); setStatus("Category added.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not add category."); }
    finally { setBusy(false); }
  }
  async function markMessage(message: Message) {
    if (message.read) return;
    try { await request(`/api/admin/messages/${message.id}/read`, { method: "PATCH" }); setMessages((current) => current.map((item) => item.id === message.id ? { ...item, read: true } : item)); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not update message."); }
  }
  async function toggleMessageImportant(message: Message) {
    const important = !message.important;
    try {
      await request(`/api/admin/messages/${message.id}/important`, { method: "PATCH", body: JSON.stringify({ important }) });
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, important } : item));
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update message importance."); }
  }
  async function confirmMessageDelete() {
    const message = pendingMessageDelete;
    if (!message) return;
    setBusy(true); setStatus("");
    try {
      await request(`/api/admin/messages/${message.id}`, { method: "DELETE" });
      setMessages((current) => {
        const next = current.filter((item) => item.id !== message.id);
        setMessagePage((page) => Math.min(page, Math.max(0, Math.ceil(next.length / 10) - 1)));
        return next;
      });
      setPendingMessageDelete(null); setStatus("Message deleted.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not delete message."); }
    finally { setBusy(false); }
  }
  async function markRegistration(item: Registration) {
    if (item.read) return;
    try { await request(`/api/admin/brm-registrations/${item.id}/read`, { method: "PATCH" }); setRegistrations((current) => current.map((row) => row.id === item.id ? { ...row, read: true } : row)); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not update registration."); }
  }
  async function confirmRegistrationDelete() {
    const item = pendingRegistrationDelete;
    if (!item) return;
    setBusy(true); setStatus("");
    try {
      await request(`/api/admin/brm-registrations/${item.id}`, { method: "DELETE" });
      const next = registrations.filter((row) => row.id !== item.id);
      setRegistrations(next);
      setRegistrationPage((page) => Math.min(page, Math.max(0, Math.ceil(next.length / 10) - 1)));
      setStatus(`${item.name}’s registration was deleted.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not delete registration."); }
    finally { setPendingRegistrationDelete(null); setBusy(false); }
  }
  async function downloadRegistrations() {
    setBusy(true); setStatus("");
    try {
      const rows = await request<Registration[]>("/api/admin/brm-registrations");
      setRegistrations(rows);
      const url = URL.createObjectURL(new Blob([registrationsToCsv(rows)], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url; link.download = `bhutan-riders-meet-riders-${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Thimphu" })}.csv`;
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Rider list downloaded: ${rows.length} ${rows.length === 1 ? "rider" : "riders"}. It contains private details, so store it safely.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not download the rider list."); }
    finally { setBusy(false); }
  }
  async function deleteGallery(item: GalleryItem) {
    if (!item.id) return;
    setPendingGalleryDelete(item);
  }
  async function confirmGalleryDelete() {
    const item = pendingGalleryDelete;
    if (!item?.id) return;
    setBusy(true); setStatus("");
    try {
      await request(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      if (item.id.startsWith("seed-")) setHiddenGalleryIds((current) => [...current, item.id!]);
      else setGallery((current) => current.filter((row) => row.id !== item.id));
      setPendingGalleryDelete(null); setStatus("Gallery post removed.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not remove gallery post."); }
    finally { setBusy(false); }
  }
  async function addAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setStatus("");
    try { await request("/api/admin/accounts", { method: "POST", body: JSON.stringify({ username: data.get("username"), email: data.get("email"), password: data.get("password") }) }); form.reset(); setStatus("Administrator added."); await load(); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not add administrator."); }
    finally { setBusy(false); }
  }
  async function removeAdmin(account: Account) {
    if (!window.confirm(`Remove administrator ${account.username}?`)) return;
    try { await request(`/api/admin/accounts/${account.id}`, { method: "DELETE" }); setAccounts((current) => current.filter((item) => item.id !== account.id)); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Could not remove administrator."); }
  }
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setStatus(""); setProfileSaved(false);
    try {
      const updated = await request<Account>("/api/admin/me", { method: "PUT", body: JSON.stringify({ displayName: data.get("displayName"), username: data.get("username"), email: data.get("email"), password: data.get("password") }) });
      setProfile(updated); form.reset(); setProfileSaved(true); setStatus("");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not save profile."); }
    finally { setBusy(false); }
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setStatus(""); setPasswordSaved(false);
    try {
      await request("/api/admin/me/password", { method: "PUT", body: JSON.stringify({ currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword"), confirmPassword: data.get("confirmPassword") }) });
      form.reset(); setPasswordSaved(true); setStatus("");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not change password."); }
    finally { setBusy(false); }
  }

  const memberPageCount = Math.max(1, Math.ceil(members.length / 6));
  const visibleMembers = members.slice(memberPage * 6, memberPage * 6 + 6);
  const sortedMessages = [...messages].sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important)) || Date.parse(b.at) - Date.parse(a.at));
  const messagePageCount = Math.max(1, Math.ceil(sortedMessages.length / 10));
  const visibleMessages = sortedMessages.slice(messagePage * 10, messagePage * 10 + 10);

  return <main className="admin-console">
    <header className="admin-console__top"><div><span>Band of Brothers MC</span><h1>Administration</h1></div>
      <details className="admin-profile-menu"><summary><span className="admin-avatar">{(profile?.displayName ?? "A").slice(0, 1).toUpperCase()}</span><span>{profile?.displayName ?? "Profile"}</span><span aria-hidden="true">⌄</span></summary><div><Link href="/admin/profile">Edit profile</Link><button type="button" onClick={logout}>Log out</button></div></details>
    </header>
    <nav className="admin-console__nav" aria-label="Administration pages">
      <Link className={view === "overview" ? "is-active" : ""} href="/admin/dashboard">Overview</Link>
      <Link className={view === "brm" ? "is-active" : ""} href="/admin/brm">BRM registrations</Link>
      <Link className={view === "join-requests" ? "is-active" : ""} href="/admin/join-requests">Join requests</Link>
      <Link className={view === "members" ? "is-active" : ""} href="/admin/members">Members</Link>
      <Link className={view === "gallery" ? "is-active" : ""} href="/admin/gallery">Gallery</Link>
      <Link className={view === "stories" ? "is-active" : ""} href="/admin/stories">Stories</Link>
      <Link className={view === "announcements" ? "is-active" : ""} href="/admin/announcements">Announcements</Link>
      {profile?.primary && <Link className={view === "accounts" ? "is-active" : ""} href="/admin/accounts">Account access</Link>}
      <Link className={view === "messages" ? "is-active" : ""} href="/admin/messages">Messages</Link>
    </nav>
    {status && <p className="admin-console__status" role="status">{status}</p>}

    {view === "overview" && <section className="admin-notification-cards" aria-label="Overview counts">
      <Link href="/admin/messages"><span>New contact messages</span><strong>{summary.unreadMessages}</strong><small>Open messages →</small></Link>
      <Link href="/admin/messages"><span>Total contact messages</span><strong>{summary.totalMessages}</strong><small>View all messages →</small></Link>
      <Link href="/admin/brm"><span>New BRM registrations</span><strong>{summary.unreadRegistrations}</strong><small>View attendee details →</small></Link>
      <Link href="/admin/brm"><span>All BRM registrations</span><strong>{summary.registrations}</strong><small>Open registration list →</small></Link>
      <Link href="/admin/join-requests"><span>Pending join requests</span><strong>{summary.pendingJoinRequests}</strong><small>Review applications →</small></Link>
      <Link href="/admin/members"><span>Members listed</span><strong>{summary.members}</strong><small>View member profiles →</small></Link>
    </section>}

    {view === "brm" && <section><div className="admin-section-heading"><div><p>Private event information</p><h2>BRM registrations</h2></div><span>{registrations.length} total · {registrations.filter((item) => !item.read).length} new</span></div>
      {registrations.length > 0 && <div className="admin-registration-tools"><button type="button" className="admin-primary" disabled={busy} onClick={() => void downloadRegistrations()}>Download rider list</button><small>Opens in Excel or Google Sheets</small></div>}
      {registrations.length === 0 ? <p className="admin-empty">No registrations received yet.</p> : <><div className="admin-registration-list">{[...registrations].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(registrationPage * 10, registrationPage * 10 + 10).map((item) => <article key={item.id} className={`admin-record ${item.read ? "" : "is-new"}`} onClick={() => void markRegistration(item)}><div className="admin-record__head"><div><span>{item.read ? "Received" : "New registration"}</span><h3>{item.name}</h3></div><time>{new Date(item.at).toLocaleString()}</time></div><div className="admin-registration-grid">{[["Email", item.email], ["Phone", item.phone], ["CID", item.cidNumber], ["Dzongkhag", item.dzongkhag], ["Motorcycle", item.motorcycle], ["Emergency contact", item.emergencyContact], ["Experience", item.experience], ["Blood group", item.bloodGroup || "Not provided"], ["Meal", item.mealPreference], ["T-shirt", item.shirtSize], ["Club / affiliation", item.affiliation || "—"], ["Pillion", item.pillion]].map(([label, value]) => <p key={label}><span>{label}</span><b>{value}</b></p>)}</div><div className="admin-registration-actions"><button type="button" aria-label={`Delete registration from ${item.name}`} onClick={(event) => { event.stopPropagation(); setPendingRegistrationDelete(item); }}>Delete</button></div></article>)}</div>{registrations.length > 10 && <nav className="admin-pagination" aria-label="BRM registration pages"><button type="button" onClick={() => setRegistrationPage((page) => Math.max(0, page - 1))} disabled={registrationPage === 0}>Previous</button><span>Page {registrationPage + 1} of {Math.ceil(registrations.length / 10)}</span><button type="button" onClick={() => setRegistrationPage((page) => Math.min(Math.ceil(registrations.length / 10) - 1, page + 1))} disabled={registrationPage >= Math.ceil(registrations.length / 10) - 1}>Next</button></nav>}</>}
    </section>}

    {view === "members" && <section><div className="admin-section-heading"><div><p>Club leadership</p><h2>Members</h2></div><button type="button" onClick={addMember} disabled={Boolean(memberDraft)}>Add member +</button></div><p className="admin-helper">Update member profiles and add private email addresses for announcements.</p><div className="admin-member-cards">{visibleMembers.map((member) => memberDraft?.id === member.id ? <article className="admin-member-card is-editing" key={member.id}><form onSubmit={saveMember}><div className="admin-member-card__photo">{memberDraft.image ? <img src={memberDraft.image} alt={`${memberDraft.name || "Member"} profile preview`} /> : <div className="admin-member-photo-empty">Photo placeholder</div>}</div><label>Profile photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void uploadMemberImage(memberDraft.id, event.target.files?.[0])} /></label><label>Position<input required value={memberDraft.role} onChange={(event) => setMemberDraft({ ...memberDraft, role: event.target.value })} /></label><label>Name<input required value={memberDraft.name} onChange={(event) => setMemberDraft({ ...memberDraft, name: event.target.value })} /></label><label>Private email for announcements<input type="email" value={memberDraft.email ?? ""} onChange={(event) => setMemberDraft({ ...memberDraft, email: event.target.value })} maxLength={200} /></label><label>Short description<textarea required rows={3} value={memberDraft.description} onChange={(event) => setMemberDraft({ ...memberDraft, description: event.target.value })} /></label><div className="admin-member-card__actions"><button className="admin-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button><button type="button" className="admin-remove" onClick={cancelMemberEdit}>Cancel</button></div></form></article> : <article className="admin-member-card" key={member.id}><div className="admin-member-card__photo">{member.image ? <img src={member.image} alt={`Portrait of ${member.name}`} /> : <div className="admin-member-photo-empty">Photo placeholder</div>}</div><div className="admin-member-card__copy"><span>{member.role}</span><h3>{member.name || "New member"}</h3><p>{member.description}</p>{member.email && <small>Email saved for announcements</small>}</div><div className="admin-member-card__actions"><button type="button" className="admin-primary" onClick={() => editMember(member)}>Update profile</button><button type="button" className="admin-remove" onClick={() => void removeMember(member)}>Remove</button></div></article>)}</div>{memberPageCount > 1 && <nav className="admin-member-pagination" aria-label="Member cards pages"><span>Page {String(memberPage + 1).padStart(2, "0")} / {String(memberPageCount).padStart(2, "0")}</span><div><button type="button" disabled={memberPage === 0} onClick={() => setMemberPage((page) => Math.max(0, page - 1))}>← Previous</button>{Array.from({ length: memberPageCount }, (_, index) => <button type="button" key={index} className={memberPage === index ? "is-current" : ""} aria-current={memberPage === index ? "page" : undefined} onClick={() => setMemberPage(index)}>{String(index + 1).padStart(2, "0")}</button>)}<button type="button" disabled={memberPage >= memberPageCount - 1} onClick={() => setMemberPage((page) => Math.min(memberPageCount - 1, page + 1))}>Next →</button></div></nav>}</section>}

    {view === "join-requests" && <AdminJoinRequests />}
    {view === "members" && <AdminClubMembers />}
    {view === "stories" && <AdminStories />}
    {view === "announcements" && <AdminAnnouncements />}
    {view === "gallery" && <section><div className="admin-section-heading"><div><p>Moments from the road</p><h2>Gallery</h2></div></div><form onSubmit={addGallery} className="admin-gallery-form"><label>Image title<input name="title" required maxLength={160} /></label><label>Category<select name="category" value={galleryCategory} onChange={(event) => { if (event.target.value === "__add_category__") setShowAddCategory(true); else setGalleryCategory(event.target.value); }}><option value="Club">Club</option>{galleryCategories.filter((item) => item !== "Club").map((item) => <option value={item} key={item}>{item}</option>)}<option value="__add_category__">Add new category…</option></select></label><label className="admin-gallery-form__wide">Description<textarea name="description" required maxLength={1200} rows={3} /></label><label className="admin-gallery-form__wide">Image (PNG, JPG or WebP, max 5 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" required /></label><button className="admin-primary" disabled={busy}>Upload image</button></form><div className="admin-gallery-live"><p className="gallery-eyebrow">Moments from the road</p><h2 className="gallery-heading">The journey, in pictures.</h2><p className="gallery-lead">Meet the people behind the brotherhood. Real photographs from our rides, gatherings and moments with the community.</p><GalleryBrowser items={galleryItems} extraItems={gallery.map((item) => ({ id: item.id, title: item.title, description: item.description, category: item.category, imageLabel: item.title, image: item.image, ratio: item.ratio }))} loadPublicUploads={false} hiddenIds={hiddenGalleryIds} overrides={galleryOverrides.map((item) => ({ ...item, imageLabel: item.title }))} onDelete={(item) => void deleteGallery(item)} onEdit={(item) => editGallery(item)} /></div>{showAddCategory && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setShowAddCategory(false); }}><section className="admin-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-category-title"><span>Gallery settings</span><h2 id="admin-category-title">Add new category</h2><form className="admin-category-form" onSubmit={addGalleryCategory}><label htmlFor="new-gallery-category">Category name</label><input id="new-gallery-category" name="categoryName" required minLength={2} maxLength={40} autoFocus /><div><button type="button" onClick={() => setShowAddCategory(false)} disabled={busy}>Cancel</button><button type="submit" className="admin-confirm-remove" disabled={busy}>{busy ? "Saving…" : "Add category"}</button></div></form></section></div>}</section>}

    {view === "accounts" && profile?.primary && <section><div className="admin-section-heading"><div><p>Account access</p><h2>Administrators</h2></div><span>{accounts.length} accounts</span></div><p className="admin-helper">Add another trusted club administrator. Passwords are stored as salted hashes.</p><form className="admin-account-form" onSubmit={addAdmin}><label>Username<input name="username" required maxLength={80} /></label><label>Gmail / email<input name="email" type="email" required maxLength={200} /></label><label>Password<input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" /></label><button className="admin-primary" disabled={busy}>Add administrator</button></form><div className="admin-account-list">{accounts.map((account) => <article key={account.id}><div><b>{account.username}{account.primary && <em className="admin-primary-badge">Primary admin</em>}</b><span>{account.email}</span></div>{!account.primary && <button type="button" onClick={() => void removeAdmin(account)}>Remove</button>}</article>)}</div></section>}

    {view === "messages" && <section><div className="admin-section-heading"><div><p>Contact form inbox</p><h2>Messages</h2></div><span>{messages.filter((message) => !message.read).length} unread · {messages.filter((message) => message.important).length} important</span></div>{messages.length === 0 ? <p className="admin-empty">No messages received yet.</p> : <><div className="admin-message-list">{visibleMessages.map((message) => <article key={message.id} className={`${message.read ? "" : "is-new"} ${message.important ? "is-important" : ""}`} onClick={() => void markMessage(message)}><div className="admin-message-head"><b>{message.name}</b><a href={`mailto:${message.email}`} onClick={(event) => event.stopPropagation()}>{message.email}</a><time>{new Date(message.at).toLocaleString()}</time><div className="admin-message-actions"><button type="button" className={message.important ? "is-starred" : ""} aria-label={message.important ? "Remove important mark" : "Mark message important"} aria-pressed={Boolean(message.important)} title={message.important ? "Remove important mark" : "Mark important"} onClick={(event) => { event.stopPropagation(); void toggleMessageImportant(message); }}>{message.important ? "★" : "☆"}</button><button type="button" aria-label={`Delete message from ${message.name}`} title="Delete message" onClick={(event) => { event.stopPropagation(); setPendingMessageDelete(message); }}>×</button></div></div><p>{message.message}</p><small>{message.read ? "Read" : "New · click message to mark as read"}</small></article>)}</div>{messagePageCount > 1 && <nav className="admin-pagination" aria-label="Message pages"><button type="button" disabled={messagePage === 0} onClick={() => setMessagePage((page) => Math.max(0, page - 1))}>Previous</button><span>Page {messagePage + 1} of {messagePageCount}</span><button type="button" disabled={messagePage >= messagePageCount - 1} onClick={() => setMessagePage((page) => Math.min(messagePageCount - 1, page + 1))}>Next</button></nav>}</>}</section>}

    {view === "profile" && profile && <section className="admin-profile-edit"><div className="admin-section-heading"><div><p>Administrator settings</p><h2>Edit profile</h2></div></div><form className="admin-profile-form" onSubmit={saveProfile}><label>Profile name<input name="displayName" defaultValue={profile.displayName} required maxLength={100} onChange={() => setProfileSaved(false)} /></label><label>Username<input name="username" defaultValue={profile.username} readOnly={profile.primary} required maxLength={80} onChange={() => setProfileSaved(false)} /></label><label>Email<input name="email" type="email" defaultValue={profile.email} readOnly={profile.primary} required maxLength={200} onChange={() => setProfileSaved(false)} /></label>{profile.primary && <p className="admin-helper">Primary admin username and email are seeded from deployment settings and are read-only here.</p>}<button className="admin-primary" disabled={busy}>{busy ? "Saving…" : profileSaved ? "Saved" : "Save profile"}</button>{profileSaved && <p className="admin-form-saved" role="status">Profile saved.</p>}</form><div className="admin-password-change"><div><span>Account security</span><h3>Change password</h3><p>Enter your current password, then type and confirm the new one.</p></div><form className="admin-profile-form" onSubmit={changePassword}><label>Current password<div className="admin-password-input"><input name="currentPassword" type={showCurrentPassword ? "text" : "password"} required maxLength={200} autoComplete="current-password" onChange={() => setPasswordSaved(false)} /><button type="button" onClick={() => setShowCurrentPassword((value) => !value)} aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}><EyeIcon visible={showCurrentPassword} /></button></div></label><label>New password<div className="admin-password-input"><input name="newPassword" type={showNewPassword ? "text" : "password"} required minLength={10} maxLength={200} autoComplete="new-password" onChange={() => setPasswordSaved(false)} /><button type="button" onClick={() => setShowNewPassword((value) => !value)} aria-label={showNewPassword ? "Hide new password" : "Show new password"}><EyeIcon visible={showNewPassword} /></button></div></label><label>Rewrite new password<div className="admin-password-input"><input name="confirmPassword" type={showConfirmPassword ? "text" : "password"} required minLength={10} maxLength={200} autoComplete="new-password" onChange={() => setPasswordSaved(false)} /><button type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"}><EyeIcon visible={showConfirmPassword} /></button></div></label><button className="admin-primary" disabled={busy}>{busy ? "Saving…" : passwordSaved ? "Saved" : "Change password"}</button>{passwordSaved && <p className="admin-form-saved" role="status">Password saved.</p>}</form></div></section>}
    {editingGallery && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditingGallery(null); }}><section className="admin-confirm-dialog admin-gallery-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="gallery-edit-title"><span>Gallery post</span><h2 id="gallery-edit-title">Update picture</h2><form className="admin-category-form" onSubmit={saveGallery}><label htmlFor="gallery-edit-title-input">Image title</label><input id="gallery-edit-title-input" name="title" defaultValue={editingGallery.title} required maxLength={160} /><label htmlFor="gallery-edit-category">Category</label><select id="gallery-edit-category" name="category" defaultValue={editingGallery.category}>{galleryCategories.map((item) => <option value={item} key={item}>{item}</option>)}</select><label htmlFor="gallery-edit-description">Description</label><textarea id="gallery-edit-description" name="description" defaultValue={editingGallery.description} required maxLength={1200} rows={4} /><label htmlFor="gallery-edit-image">Replace image (optional, max 5 MB)</label><input id="gallery-edit-image" name="image" type="file" accept="image/png,image/jpeg,image/webp" /><div><button type="button" onClick={() => setEditingGallery(null)} disabled={busy}>Cancel</button><button type="submit" className="admin-confirm-remove" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></section></div>}    {pendingGalleryDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPendingGalleryDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="gallery-confirm-title" aria-describedby="gallery-confirm-description"><span>Gallery post</span><h2 id="gallery-confirm-title">Remove this picture?</h2><p id="gallery-confirm-description">“{pendingGalleryDelete.title}” will be removed from the public gallery.</p><div><button type="button" onClick={() => setPendingGalleryDelete(null)} disabled={busy}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmGalleryDelete()} disabled={busy}>{busy ? "Removing…" : "Remove post"}</button></div></section></div>}
    {pendingRegistrationDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPendingRegistrationDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="registration-delete-title" aria-describedby="registration-delete-description"><span>BRM registration</span><h2 id="registration-delete-title">Delete this registration?</h2><p id="registration-delete-description">All details for {pendingRegistrationDelete.name} ({pendingRegistrationDelete.phone}) will be permanently deleted. They can register again afterwards.</p><div><button type="button" autoFocus onClick={() => setPendingRegistrationDelete(null)} disabled={busy}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmRegistrationDelete()} disabled={busy}>{busy ? "Deleting…" : "Delete registration"}</button></div></section></div>}
    {pendingMessageDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPendingMessageDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="message-delete-title" aria-describedby="message-delete-description"><span>Contact message</span><h2 id="message-delete-title">Delete this message?</h2><p id="message-delete-description">The message from {pendingMessageDelete.name} will be permanently deleted.</p><div><button type="button" onClick={() => setPendingMessageDelete(null)} disabled={busy}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmMessageDelete()} disabled={busy}>{busy ? "Deleting…" : "Delete message"}</button></div></section></div>}
    {editingGallery && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditingGallery(null); }}><section className="admin-confirm-dialog admin-gallery-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="gallery-edit-title"><span>Gallery post</span><h2 id="gallery-edit-title">Update picture</h2><form className="admin-category-form" onSubmit={saveGallery}><label htmlFor="gallery-edit-title-input">Image title</label><input id="gallery-edit-title-input" name="title" defaultValue={editingGallery.title} required maxLength={160} /><label htmlFor="gallery-edit-category">Category</label><select id="gallery-edit-category" name="category" defaultValue={editingGallery.category}>{galleryCategories.map((item) => <option value={item} key={item}>{item}</option>)}</select><label htmlFor="gallery-edit-description">Description</label><textarea id="gallery-edit-description" name="description" defaultValue={editingGallery.description} required maxLength={1200} rows={4} /><label htmlFor="gallery-edit-image">Replace image (optional, max 5 MB)</label><input id="gallery-edit-image" name="image" type="file" accept="image/png,image/jpeg,image/webp" /><div><button type="button" onClick={() => setEditingGallery(null)} disabled={busy}>Cancel</button><button type="submit" className="admin-confirm-remove" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></div></form></section></div>}    {pendingGalleryDelete && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setPendingGalleryDelete(null); }}><section className="admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="gallery-confirm-title" aria-describedby="gallery-confirm-description"><span>Gallery post</span><h2 id="gallery-confirm-title">Remove this picture?</h2><p id="gallery-confirm-description">“{pendingGalleryDelete.title}” will be removed from the public gallery.</p><div><button type="button" onClick={() => setPendingGalleryDelete(null)} disabled={busy}>Cancel</button><button type="button" className="admin-confirm-remove" onClick={() => void confirmGalleryDelete()} disabled={busy}>{busy ? "Removing…" : "Remove post"}</button></div></section></div>}
  </main>;
}
