"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function AdminLoginPage() {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("Signing in…");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`${api}/api/admin/login`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not sign in.");
      router.push("/admin/dashboard");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not sign in."); }
  }
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <p className="brm-eyebrow">Club administration</p>
        <h1 id="admin-login-title">Welcome back.</h1>
        <p className="admin-login-lead">Sign in to continue to the administration area.</p>
        <form className="admin-login-form" onSubmit={submit}>
          <label htmlFor="admin-identity">Username or Gmail</label>
          <input id="admin-identity" name="identity" type="text" autoComplete="username" placeholder="Enter username or Gmail" required />
          <div className="admin-password-label"><label htmlFor="admin-password">Password</label><Link href="/admin/forgot-password">Forgot password?</Link></div>
          <div className="admin-password-wrap">
            <input id="admin-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter password" required />
            <button className="admin-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
              {showPassword ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-3.1 3.7M6.2 6.2C4.1 7.7 3 12 3 12s3.5 7 9 7a10.7 10.7 0 0 0 3-.4" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>}
            </button>
          </div>
          <button type="submit">Login</button>
          <p className="admin-login-notice" role="status" aria-live="polite">{notice}</p>
        </form>
        <p className="admin-login-foot">Authorised club administrators only.</p>
      </section>
    </main>
  );
}
