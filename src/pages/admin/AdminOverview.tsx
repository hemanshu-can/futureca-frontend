import { useEffect, useState } from "react";
import { fetchOverview } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { OverviewStats } from "../../types";
import { inr } from "../../lib/format";

export default function AdminOverview() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [revenueBySubject, setRevenueBySubject] = useState<{ subjectSlug: string; amount: number }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchOverview()
      .then((d) => {
        setStats(d.stats);
        setRevenueBySubject(d.revenueBySubject);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="empty-state">{error}</div>;
  if (!stats) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="stat-grid">
        <div className="stat gold">
          <div className="val">{inr(stats.revenue)}</div>
          <div className="lbl">Total revenue</div>
        </div>
        <div className="stat violet">
          <div className="val">{inr(stats.profit)}</div>
          <div className="lbl">Estimated profit</div>
        </div>
        <div className="stat">
          <div className="val">{stats.purchases}</div>
          <div className="lbl">Orders</div>
        </div>
        <div className="stat">
          <div className="val">{stats.users}</div>
          <div className="lbl">Users</div>
        </div>
        <div className="stat teal">
          <div className="val">{stats.subjects}</div>
          <div className="lbl">Active subjects</div>
        </div>
        <div className="stat">
          <div className="val">{inr(stats.averageOrderValue)}</div>
          <div className="lbl">Avg. order value</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Revenue by subject</div>
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {revenueBySubject.length === 0 ? (
                <tr><td colSpan={2} className="empty-state">No revenue yet.</td></tr>
              ) : (
                revenueBySubject.map((r) => (
                  <tr key={r.subjectSlug}>
                    <td>{r.subjectSlug}</td>
                    <td>{inr(r.amount)}</td>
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
