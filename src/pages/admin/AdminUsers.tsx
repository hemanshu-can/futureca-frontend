import { Fragment, useEffect, useState } from "react";
import { fetchUsers } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { AdminUser, ProgressCounts } from "../../types";
import { formatDate, initials } from "../../lib/format";

function ProgressBar({ counts, label }: { counts: ProgressCounts; label: string }) {
  return (
    <div className="user-progress">
      <div className="spread">
        <span>{label}</span>
        <b>{counts.pct}%</b>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${counts.pct}%`, background: "var(--teal)" }} />
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="empty-state">{error}</div>;

  return (
    <div className="card">
      <div className="card-title">
        Registered users <span className="pill">{users.length}</span>
      </div>
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Program</th>
              <th>Subjects</th>
              <th>Progress</th>
              <th>Last topic completed</th>
              <th>Joined</th>
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <Fragment key={u.id}>
                <tr>
                  <td>
                    <div className="row">
                      <div className="profile-avatar" style={{ width: 26, height: 26, fontSize: 10 }}>{initials(u.name)}</div>
                      <span>{u.name}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`pill ${u.role === "admin" ? "violet" : "teal"}`}>{u.role}</span>
                  </td>
                  <td>{u.program?.name ?? "-"}</td>
                  <td>{u.purchasedSubjects}</td>
                  <td>
                    <ProgressBar
                      counts={u.progress.overall}
                      label={`${u.progress.overall.done} of ${u.progress.overall.total} topics`}
                    />
                  </td>
                  <td>{u.progress.lastCompletedAt ? formatDate(u.progress.lastCompletedAt) : "-"}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn sm"
                      aria-expanded={openId === u.id}
                      aria-label={`Subject progress for ${u.name}`}
                      onClick={() => setOpenId(openId === u.id ? null : u.id)}
                    >
                      {openId === u.id ? "Hide" : "Details"}
                    </button>
                  </td>
                </tr>
                {openId === u.id && (
                  <tr>
                    <td colSpan={9}>
                      {u.progress.subjects.length === 0 ? (
                        <span className="muted">No subjects unlocked.</span>
                      ) : (
                        <div className="user-progress-grid">
                          {u.progress.subjects.map((s) => (
                            <ProgressBar key={s.subjectId} counts={s} label={`${s.name} · ${s.done}/${s.total}`} />
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
