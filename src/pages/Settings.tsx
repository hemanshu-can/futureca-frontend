import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useProgress } from "../context/ProgressContext";
import { errorMessage } from "../api/client";
import { getPrefs, setPref, type Prefs } from "../lib/prefs";
import { initials } from "../lib/format";

const THEMES: { value: Prefs["theme"]; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

const DENSITIES: { value: Prefs["density"]; label: string }[] = [
  { value: "comfortable", label: "Comfortable" },
  { value: "compact", label: "Compact" },
];

const FONT_SIZES: { value: Prefs["fontSize"]; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState<Prefs>(() => getPrefs());
  const { reset } = useProgress();
  const [resetNote, setResetNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [resetting, setResetting] = useState(false);

  async function handleReset() {
    if (!confirm("Clear ALL mastery progress across every subject? This cannot be undone.")) return;
    setResetting(true);
    setResetNote(null);
    try {
      await reset();
      setResetNote({ ok: true, text: "Mastery progress reset." });
    } catch (err) {
      setResetNote({ ok: false, text: errorMessage(err, "Could not reset progress. Please try again.") });
    } finally {
      setResetting(false);
    }
  }

  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    setPref(key, value);
    setPrefs((prev) => ({ ...prev, [key]: value }));
  }

  function selectRow<K extends keyof Prefs>(
    key: K,
    label: string,
    desc: string,
    options: { value: Prefs[K]; label: string }[]
  ) {
    return (
      <div className="setting-row">
        <div className="setting-info">
          <div className="setting-name">{label}</div>
          <div className="setting-desc">{desc}</div>
        </div>
        <select
          className="field-select"
          value={prefs[key]}
          onChange={(e) => update(key, e.target.value as Prefs[K])}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="card-title">Account &amp; profile</div>
        <div className="settings-account">
          <div className="profile-avatar" style={{ width: 52, height: 52, fontSize: 18 }}>{initials(user?.name ?? "")}</div>
          <div className="profile-info">
            <span className="profile-name">{user?.name}</span>
            <span className="profile-email">{user?.email}</span>
            <span className="pill violet" style={{ marginTop: 6 }}>{user?.role === "admin" ? "Administrator" : "Student"}</span>
          </div>
          <button
            className="btn danger settings-signout"
            onClick={() => {
              signOut();
              navigate("/login");
            }}
          >
            Sign out
          </button>
        </div>
        <p className="reset-note">
          Sessions are issued as secure JWTs and validated by the server on every request. Sign out to end this session.
        </p>
      </div>

      <div className="card">
        <div className="card-title">Appearance</div>
        {selectRow("theme", "Theme", "Choose dark or light for the interface.", THEMES)}
        {selectRow("density", "Layout density", "Compact fits more on screen; comfortable adds breathing room.", DENSITIES)}
        {selectRow("fontSize", "Font size", "Adjust the overall text size.", FONT_SIZES)}
      </div>

      <div className="card">
        <div className="card-title">Study &amp; tracking</div>
        <div className="setting-row" style={{ borderTop: "none", paddingTop: 0 }}>
          <div className="setting-info">
            <div className="setting-name">Reset mastery progress</div>
            <div className="setting-desc">Clears ticked-off sub-topics across every subject — this cannot be undone.</div>
          </div>
          <button
            className="btn settings-reset"
            onClick={handleReset}
            disabled={resetting}
          >
            Reset progress
          </button>
        </div>
        {resetNote && <p className={`settings-note ${resetNote.ok ? "ok" : "error"}`}>{resetNote.text}</p>}
      </div>
    </>
  );
}
