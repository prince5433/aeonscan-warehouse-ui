import {
  ArrowDownToLine,
  CircleHelp,
  Package,
  ShieldCheck,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, session } from "../api";
import { Brand, ErrorMessage } from "../components/Common";
import type { User } from "../types";
export default function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await api<{ token: string; user: User }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify(data),
      });
      session.set(result.token);
      onLogin(result.user);
      navigate("/warehouse");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <section className="login-story">
        <Brand />
        <div>
          <span className="eyebrow">EVERY PALLET. EVERY POSITION.</span>
          <h1>
            A clear view.
            <br />A smarter warehouse.
          </h1>
          <p>
            One connected workspace for your inventory, floor operations and
            warehouse insights.
          </p>
          <div className="login-grid" aria-hidden="true">
            {Array.from({ length: 25 }, (_, i) => (
              <div
                key={i}
                className={
                  [1, 4, 7, 10, 13, 16, 19, 22].includes(i) ? "filled" : ""
                }
              >
                {i === 0 ? (
                  <ArrowDownToLine />
                ) : [1, 4, 7, 10, 13, 16, 19, 22].includes(i) ? (
                  <Package />
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <span className="login-foot">
          Built for precision. Designed for people.
        </span>
      </section>
      <section className="login-form-wrap">
        <div className="login-form">
          <span className="pill">
            <ShieldCheck size={15} /> Secure workspace
          </span>
          <h2>Welcome back</h2>
          <p>Sign in to your warehouse workspace.</p>
          <form onSubmit={submit}>
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                required
                maxLength={150}
                placeholder="Enter your username"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                placeholder="Enter your password"
              />
            </label>
            <ErrorMessage error={error} />
            <button className="button primary full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <div className="login-help">
            <CircleHelp size={17} />
            <span>Need access? Contact your warehouse administrator.</span>
          </div>
          <div className="demo-note">
            <strong>Assessment demo</strong>
            <p>
              Use your supplied admin, auditor or technician credentials.
              Passwords are shared separately.
            </p>
          </div>
        </div>
        <small>AeonScan · IIT Bombay warehouse assessment</small>
      </section>
    </main>
  );
}
