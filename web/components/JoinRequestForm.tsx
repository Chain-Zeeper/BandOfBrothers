"use client";

import { useState, type FormEvent } from "react";
import SpamTrap from "@/components/SpamTrap";

const api = "";

export default function JoinRequestForm() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [sent, setSent] = useState(false);
  const [imageData, setImageData] = useState("");

  function selectImage(file?: File) {
    if (!file) { setImageData(""); return; }
    if (file.size > 5 * 1024 * 1024) { setStatus("Choose a profile photo up to 5 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") { setImageData(reader.result); setStatus(""); }
      else setStatus("Could not read this photo. Please choose another image.");
    };
    reader.onerror = () => setStatus("Could not read this photo. Please choose another image.");
    reader.readAsDataURL(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.delete("profilePhoto");
    setBusy(true); setStatus(""); setSent(false);
    try {
      const response = await fetch(`${api}/api/join-requests`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(formData), imageData }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not send your membership request.");
      form.reset(); setImageData(""); setSent(true); setStatus("Your request has been sent to the club administrators. They will contact you after reviewing it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send your membership request.");
    } finally { setBusy(false); }
  }

  const field = "mt-2 w-full border border-white/20 bg-[#090909] px-3 py-3 text-sm outline-none focus:border-[#d8874b]";
  return <form onSubmit={submit} className="join-request-form">
    <h2>Let’s start a conversation.</h2>
    <SpamTrap />
    <div className="join-request-fields">
      <label>Full name<input className={field} name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Email<input className={field} name="email" type="email" required maxLength={200} autoComplete="email" /></label>
      <label>Phone number<input className={field} name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
      <label>Motorcycle make / model<input className={field} name="motorcycle" required maxLength={120} /></label>
      <label>Riding experience<input className={field} name="experience" required maxLength={120} placeholder="Years riding, experience, licence class…" /></label>
      <label>Blood group<select className={field} name="bloodGroup" required defaultValue=""><option value="" disabled>Select blood group</option>{["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Prefer not to say"].map((group) => <option value={group} key={group}>{group}</option>)}</select></label>
      <div className="join-request-image-field"><span>Profile photo <small>(optional, max 5 MB)</small></span><label className="join-request-image-holder" htmlFor="join-profile-photo">{imageData ? <img src={imageData} alt="Selected profile photo preview" /> : <span><b>＋</b><small>Add a photo</small></span>}</label><input id="join-profile-photo" name="profilePhoto" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => selectImage(event.target.files?.[0])} /></div>
      <label className="join-request-wide">Why would you like to join?<textarea className={field} name="reason" required maxLength={3000} rows={5} /></label>
    </div>
    <button className="join-request-submit" disabled={busy}>{busy ? "Sending request…" : sent ? "Request sent" : "Send membership interest ↗"}</button>
    <p className="join-request-status" role="status" aria-live="polite">{status}</p>
    <p className="join-request-privacy">Your details are shared only with authorised club administrators. Submitting a request does not automatically grant membership.</p>
  </form>;
}
