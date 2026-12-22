"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ForgotPasswordPage() {
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const form = event.currentTarget;
    const email = new FormData(form).get("email");
    try {
      const response = await fetch(`${api}/api/admin/password-reset/request`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not request a reset link.");
      setSent(true);
      setNotice(result.message ?? "If an administrator account uses that email, a reset link has been sent.");
      form.reset();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not request a reset link.");
    } finally { setBusy(false); }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="forgot-password-title">
        <p className="brm-eyebrow">Club administration</p>
        <h1 id="forgot-password-title">Reset password.</h1>
        <p className="admin-login-lead">Enter the email address connected to your administrator account. We’ll send a one-time reset link if it matches.</p>
        <form className="admin-login-form" onSubmit={submit}>
          <label htmlFor="reset-email">Administrator email</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" placeholder="Enter your email" required />
          <button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          <p className="admin-login-notice" role="status" aria-live="polite">{notice}</p>
        </form>
        {sent && <p className="admin-login-foot">Check your inbox and spam folder. The link expires in 30 minutes.</p>}
        <p className="admin-recovery-back"><Link href="/admin">Back to login</Link></p>
      </section>
    </main>
  );
}
