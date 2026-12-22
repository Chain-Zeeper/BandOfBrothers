"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ResetPasswordForm({ token }: { token: string }) {
  const [notice, setNotice] = useState("");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch(`${api}/api/admin/password-reset/complete`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: values.password, confirmPassword: values.confirmPassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not reset your password.");
      setComplete(true);
      setNotice(result.message ?? "Password changed. You can now sign in with your new password.");
      form.reset();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not reset your password.");
    } finally { setBusy(false); }
  }

  if (!token) return <><p className="admin-login-notice" role="status">This reset link is missing or invalid. Request a new one.</p><p className="admin-recovery-back"><Link href="/admin/forgot-password">Request a reset link</Link></p></>;

  return (
    <>
      <form className="admin-login-form" onSubmit={submit}>
        <label htmlFor="reset-new-password">New password</label>
        <div className="admin-password-wrap">
          <input id="reset-new-password" name="password" type={showPasswords ? "text" : "password"} autoComplete="new-password" minLength={10} maxLength={200} required />
          <button className="admin-password-toggle" type="button" onClick={() => setShowPasswords((shown) => !shown)} aria-label={showPasswords ? "Hide passwords" : "Show passwords"} aria-pressed={showPasswords}>
            {showPasswords ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-3.1 3.7M6.2 6.2C4.1 7.7 3 12 3 12s3.5 7 9 7a10.7 10.7 0 0 0 3-.4" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>}
          </button>
        </div>
        <label htmlFor="reset-confirm-password">Rewrite new password</label>
        <div className="admin-password-wrap">
          <input id="reset-confirm-password" name="confirmPassword" type={showPasswords ? "text" : "password"} autoComplete="new-password" minLength={10} maxLength={200} required />
        </div>
        <button type="submit" disabled={busy || complete}>{busy ? "Saving…" : "Change password"}</button>
        <p className="admin-login-notice" role="status" aria-live="polite">{notice}</p>
      </form>
      {complete && <p className="admin-recovery-back"><Link href="/admin">Return to login</Link></p>}
    </>
  );
}
