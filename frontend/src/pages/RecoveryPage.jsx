import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";

export default function RecoveryPage({ mode }) {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "verify" || !token) return;
    let active = true;
    api.post("/auth/verify-email", { token })
      .then(({ data }) => { if (active) setMessage(data.message || "Email verified."); })
      .catch((reason) => { if (active) setError(getApiError(reason)); });
    return () => { active = false; };
  }, [mode, token]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const body = mode === "reset"
        ? { token, password: form.get("password") }
        : { email: form.get("email") };
      const { data } = await api.post(mode === "reset" ? "/auth/reset-password" : "/auth/forgot-password", body);
      setMessage(data.message || "Request completed.");
      toast.success(data.message || "Request completed");
    } catch (reason) {
      setError(getApiError(reason));
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "verify" ? "Verify your email" : mode === "reset" ? "Choose a new password" : "Reset your password";
  const needsToken = mode === "verify" || mode === "reset";
  return (
    <main className="store-container auth-page">
      <section className="auth-panel">
        <span className="eyebrow">Nexa account</span>
        <h1>{title}</h1>
        {message ? <p role="status">{message}</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {!message && (mode === "verify" ? (token ? <p>Verifying your email address…</p> : <p>This verification link is missing its token.</p>) : needsToken && !token ? <p>This link is missing its token. Request a new one and try again.</p> : (
          <form onSubmit={submit}>
            {mode === "reset" ? (
              <label>New password<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required /></label>
            ) : (
              <><p>Enter your account email. If it matches an account, we’ll send a reset link.</p><label>Email address<input name="email" type="email" autoComplete="email" required /></label></>
            )}
            <button className="button button-primary" disabled={busy}>{busy ? "Please wait…" : mode === "reset" ? "Update password" : "Send reset link"}</button>
          </form>
        ))}
        <Link to="/login">Return to sign in</Link>
      </section>
    </main>
  );
}
