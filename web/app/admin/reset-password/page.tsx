import ResetPasswordForm from "./ResetPasswordForm";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="reset-password-title">
        <p className="brm-eyebrow">Club administration</p>
        <h1 id="reset-password-title">Choose a new password.</h1>
        <p className="admin-login-lead">Use at least 10 characters. This reset link can only be used once.</p>
        <ResetPasswordForm token={token ?? ""} />
      </section>
    </main>
  );
}
