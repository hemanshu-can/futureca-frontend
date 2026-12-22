import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createNotification, fetchAdminNotifications, updateNotificationStatus } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { AdminNotification } from "../../types";
import { formatDateTime } from "../../lib/format";

const TYPE_LABELS: Record<string, string> = {
  announcement: "Announcement",
  exam: "Exam",
  study: "Study",
  offer: "Offer",
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState("announcement");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setNotifications(await fetchAdminNotifications());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCompose(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createNotification(title, body, type);
      setTitle("");
      setBody("");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: string) {
    try {
      await updateNotificationStatus(id, status);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const statusPill = (s: string) => {
    const cls = s === "published" ? "teal" : s === "rejected" ? "red" : "gold";
    return <span className={`pill ${cls}`}>{s}</span>;
  };

  return (
    <>
      <div className="card">
        <div className="card-title">Compose notification</div>
        <form onSubmit={handleCompose} style={{ marginTop: 16 }}>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label>Title</label>
              <input className="field-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Announcement title" required minLength={3} />
            </div>
            <div className="field" style={{ width: 180 }}>
              <label>Type</label>
              <select className="field-input" value={type} onChange={(e) => setType(e.target.value)}>
                {Object.entries(TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Body</label>
            <textarea className="field-input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message shown to users…" required minLength={3} />
          </div>
          {error && <div className="auth-error">{error}</div>}
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create (pending review)"}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">
          All notifications <span className="pill">{notifications.length}</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {notifications.length === 0 ? (
                <tr><td colSpan={5} className="empty-state">No notifications yet.</td></tr>
              ) : (
                notifications.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{n.title}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{n.body}</div>
                    </td>
                    <td>{TYPE_LABELS[n.type] ?? n.type}</td>
                    <td>{statusPill(n.status)}</td>
                    <td>{formatDateTime(n.createdAt)}</td>
                    <td>
                      <div className="row">
                        {n.status !== "published" && (
                          <button className="btn sm" style={{ color: "var(--teal)" }} onClick={() => setStatus(n.id, "published")}>
                            Publish
                          </button>
                        )}
                        {n.status !== "rejected" && (
                          <button className="btn sm" style={{ color: "var(--red)" }} onClick={() => setStatus(n.id, "rejected")}>
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
