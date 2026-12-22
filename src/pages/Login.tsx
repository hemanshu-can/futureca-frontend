import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api/client";

export default function Login() {
  const { user, loading, signInDemo, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!loading && user) return <Navigate to="/" replace />;

  async function handleDemo() {
    setBusy(true);
    setError("");
    try {
      await signInDemo();
      navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Unable to sign in"));
    } finally {
      setBusy(false);
    }
  }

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
      <div className="auth-card">
        <div className="auth-mark">CA</div>
        <h2>Future CA</h2>
        <p className="auth-sub">Syllabus Tracker — log in to track your CA Final progress.</p>

        {error && <div className="auth-error">{error}</div>}

        <button className="btn primary" style={{ width: "100%" }} onClick={handleDemo} disabled={busy}>
          Continue as John Doe
        </button>

        <div className="auth-divider">or sign in with email</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="field-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="field-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button className="btn" style={{ width: "100%" }} type="submit" disabled={busy}>
            Sign in
          </button>
        </form>

        <div className="auth-hint">
          <b>Demo accounts</b>
          <br />
          Student: <code>johndoe@gmail.com</code> / <code>demo123</code>
          <br />
          Admin: <code>admin@futureca.in</code> / <code>Admin@123</code>
        </div>
      </div>
    </div>
  );
}
