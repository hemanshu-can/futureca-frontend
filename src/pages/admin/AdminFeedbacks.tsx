import { useEffect, useState } from "react";
import { fetchAdminFeedbacks } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { FeedbackItem } from "../../types";
import { formatDateTime, initials } from "../../lib/format";

export default function AdminFeedbacks() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminFeedbacks()
      .then(setFeedbacks)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="empty-state">{error}</div>;

  return (
    <div className="card">
      <div className="card-title">
        User feedback <span className="pill">{feedbacks.length}</span>
      </div>
      <div className="table-wrap" style={{ marginTop: 16 }}>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Rating</th>
              <th>Message</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {feedbacks.length === 0 ? (
              <tr><td colSpan={4} className="empty-state">No feedback yet.</td></tr>
            ) : (
              feedbacks.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div className="row">
                      <div className="profile-avatar" style={{ width: 26, height: 26, fontSize: 10 }}>{initials(f.user.name)}</div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{f.user.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{f.user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="rating-stars">{"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}</td>
                  <td>{f.message}</td>
                  <td>{formatDateTime(f.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
