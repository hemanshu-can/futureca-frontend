import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { usePrograms } from "../context/ProgramContext";

/** The student's program at the top of the sidebar; a dropdown when there are several. */
export default function ProgramSwitcher() {
  const { program, programs, select } = usePrograms();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onChange(id: string) {
    setError("");
    setSaving(true);
    try {
      await select(id);
      // The open subject belongs to the program that was just left.
      if (pathname.startsWith("/subject/")) navigate("/");
    } catch (err) {
      setError(errorMessage(err, "Could not switch the program. Please try again."));
      setSaving(false);
    }
  }

  if (!program) return null;
  return (
    <div className="program-switcher">
      {programs.length > 1 ? (
        <select
          className="field-select"
          aria-label="Program"
          value={program.id}
          disabled={saving}
          onChange={(e) => void onChange(e.target.value)}
        >
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      ) : (
        <div className="program-name">{program.name}</div>
      )}
      {error && (
        <p className="settings-note error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
