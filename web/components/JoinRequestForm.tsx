"use client";

import { useState, type FormEvent } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function JoinRequestForm() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setStatus(""); setSent(false);
    try {
      const response = await fetch(`${api}/api/join-requests`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not send your membership request.");
      form.reset(); setSent(true); setStatus("Your request has been sent to the club administrators. They will contact you after reviewing it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send your membership request.");
    } finally { setBusy(false); }
  }

  const field = "mt-2 w-full border border-white/20 bg-[#090909] px-3 py-3 text-sm outline-none focus:border-[#d8874b]";
  return <form onSubmit={submit} className="join-request-form">
    <h2>Let’s start a conversation.</h2>
    <div className="join-request-fields">
      <label>Full name<input className={field} name="name" required maxLength={100} autoComplete="name" /></label>
      <label>Email<input className={field} name="email" type="email" required maxLength={200} autoComplete="email" /></label>
      <label>Phone number<input className={field} name="phone" type="tel" required maxLength={30} autoComplete="tel" /></label>
      <label>Motorcycle make / model<input className={field} name="motorcycle" required maxLength={120} /></label>
      <label>Riding experience<input className={field} name="experience" required maxLength={120} placeholder="Years riding, experience, licence class…" /></label>
      <label className="join-request-wide">Why would you like to join?<textarea className={field} name="reason" required maxLength={3000} rows={5} /></label>
    </div>
    <button className="join-request-submit" disabled={busy}>{busy ? "Sending request…" : sent ? "Request sent" : "Send membership interest ↗"}</button>
    <p className="join-request-status" role="status" aria-live="polite">{status}</p>
    <p className="join-request-privacy">Your details are shared only with authorised club administrators. Submitting a request does not automatically grant membership.</p>
  </form>;
}
