import { useCallback, useEffect, useState, type FormEvent } from "react";
import { fetchFeedbacks, submitFeedback } from "../api/feedback";
import { errorMessage } from "../api/client";
import type { FeedbackItem } from "../types";
import { formatDateTime, initials } from "../lib/format";

export default function Feedback() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const load = useCallback(async () => {
    try {
      setFeedbacks(await fetchFeedbacks());
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess(false);
    try {
      await submitFeedback(rating, message);
      setMessage("");
      setSuccess(true);
      await load();
    } catch (err) {
      setError(errorMessage(err, "Failed to submit feedback"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-title">Share your feedback</div>
        <p className="section-desc">Help us improve the tracker with your thoughts and suggestions.</p>
        {error && <div className="auth-error">{error}</div>}
        {success && <div className="pill teal" style={{ marginBottom: 12 }}>Thanks! Your feedback has been recorded.</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Rating</label>
            <div>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="btn sm"
                  style={{ marginRight: 6, background: rating >= n ? "rgba(245,183,78,0.15)" : undefined, color: rating >= n ? "var(--gold)" : undefined, borderColor: rating >= n ? "rgba(245,183,78,0.4)" : undefined }}
                  aria-label={`${n} star`}
                >
                  ★
                </button>
              ))}
              <span className="muted" style={{ marginLeft: 8 }}>{rating}/5</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="fb-message">Message</label>
            <textarea
              id="fb-message"
              className="field-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What's working well? What could be better?"
              required
              minLength={3}
            />
          </div>
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Submitting…" : "Submit feedback"}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">
          Recent feedback <span className="pill">{feedbacks.length}</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 16 }}>
          {feedbacks.length === 0 ? (
            <div className="empty-state">No feedback yet.</div>
          ) : (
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
                {feedbacks.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="row">
                        <div className="profile-avatar" style={{ width: 26, height: 26, fontSize: 10 }}>{initials(f.user.name)}</div>
                        <span>{f.user.name}</span>
                      </div>
                    </td>
                    <td className="rating-stars">{"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}</td>
                    <td>{f.message}</td>
                    <td>{formatDateTime(f.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
