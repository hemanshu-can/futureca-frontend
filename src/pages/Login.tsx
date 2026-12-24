import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL, errorMessage } from "../api/client";

// Standard Google "G" mark so the button reads as a real Google button.
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {hidden ? (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          <path d="M1 1l22 22" />
        </>
      ) : (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

function BrandLogo() {
  return (
    <div className="auth-logo">
      <span className="auth-mark">CA</span>
      <div>
        <div className="auth-logo-name">Future CA</div>
        <div className="auth-logo-sub">Syllabus Tracker</div>
      </div>
    </div>
  );
}

const FEATURES = [
  "Chapter-wise syllabus for every CA Final subject",
  "Track mastery topic by topic",
  "Marks weightage and exam countdown at a glance",
];

export default function Login() {
  const { user, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // If the backend bounces us back from a failed/cancelled OAuth flow, surface
  // the error once and clean the query string from the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      setError("Sign-in was cancelled or failed. Please try again.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  if (!loading && user) return <Navigate to="/" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(email, password);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Invalid email or password"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-wrap">
        <div className="auth-shell">
          <aside className="auth-brand">
            <BrandLogo />
            <div className="auth-brand-body">
              <span className="pill gold">CA Final · May 2027</span>
              <h1>Your entire CA Final syllabus, one clear plan.</h1>
              <p>
                Future CA turns the CA Final syllabus into a trackable study plan — chapter
                weightage, topic-level progress and exam preparation in one place.
              </p>
              <ul className="auth-features">
                {FEATURES.map((feature) => (
                  <li key={feature}>
                    <span className="auth-feature-ico">
                      <CheckIcon />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div className="auth-brand-foot">Syllabus Tracker · CA Final</div>
          </aside>

          <main className="auth-panel">
            <div className="auth-panel-inner">
              <div className="auth-mobile-logo">
                <BrandLogo />
              </div>
              <h2>Sign in or create your account</h2>
              <p className="auth-sub">Pick up where you left off, or get started in one click.</p>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <a
                className={`btn auth-google-btn${busy ? " disabled" : ""}`}
                href={`${API_BASE_URL}/auth/google`}
                aria-disabled={busy}
                onClick={(e) => {
                  if (busy) e.preventDefault();
                }}
              >
                <GoogleIcon /> Continue with Google
              </a>
              <p className="auth-google-note">
                First time here? Your account is created automatically. We only use your
                Google account for sign-in — we never post or access your data.
              </p>

              <div className="auth-divider">Existing account? Sign in with email</div>

              <form onSubmit={handleSubmit} className="auth-form">
                <div className="field">
                  <label htmlFor="email">Email address</label>
                  <input
                    id="email"
                    name="email"
                    className="field-input auth-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="password">Password</label>
                  <div className="auth-password-wrap">
                    <input
                      id="password"
                      name="password"
                      className="field-input auth-input"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      <EyeIcon hidden={!showPassword} />
                    </button>
                  </div>
                </div>
                <button className="btn primary auth-submit" type="submit" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in"}
                </button>
              </form>

            </div>
          </main>
        </div>

        <p className="auth-copyright">
          © {new Date().getFullYear()} Future CA · Syllabus Tracker
        </p>
      </div>
    </div>
  );
}
