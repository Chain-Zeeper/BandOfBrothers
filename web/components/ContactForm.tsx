"use client";
import { useState, type FormEvent } from "react";
import SpamTrap from "@/components/SpamTrap";

const api = "";

export default function ContactForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const res = await fetch(`${api}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (res.status === 429) {
        const result = await res.json().catch(() => ({}));
        setStatus(result.error ?? "Too many messages. Please try again later."); return;
      }
      if (!res.ok) throw new Error();
      form.reset();
      setStatus("Message sent.");
    } catch {
      setStatus("Message not sent. Check your details and try again.");
    } finally { setBusy(false); }
  }
  const field = "mt-2 w-full border-b border-white/40 bg-transparent py-2 focus:border-bone outline-none";
  return (
    <form onSubmit={send} className="contact-form grid gap-7 text-sm sm:grid-cols-2">
      <h3 className="font-display text-3xl uppercase sm:col-span-2">Send us a message.</h3>
      <SpamTrap />
      <label>Full name<input name="name" required maxLength={100} className={field} /></label>
      <label>Email<input name="email" type="email" required maxLength={200} className={field} /></label>
      <label className="sm:col-span-2">Your message<textarea name="message" required maxLength={3000} rows={5} className={field} /></label>
      <button disabled={busy} className="justify-self-start bg-white/15 px-6 py-3 font-bold disabled:opacity-50">{busy ? "Sending…" : "Send message ↗"}</button>
      <p role="status" className="sm:col-span-2">{status}</p>
      <p className="text-xs text-stone sm:col-span-2">Your information is shared only with authorised club administrators.</p>
    </form>
  );
}
