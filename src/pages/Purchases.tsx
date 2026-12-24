import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { fetchPurchases, purchaseSubject } from "../api/purchases";
import { errorMessage } from "../api/client";
import type { AppData } from "../components/AppLayout";
import type { Purchase } from "../types";
import { formatDate, inr } from "../lib/format";

export default function Purchases() {
  const { subjects, refreshSubjects } = useOutletContext<AppData>();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setPurchases(await fetchPurchases());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function buy(id: string) {
    setBusy(id);
    setError("");
    try {
      await purchaseSubject(id);
      await refreshSubjects();
      await load();
    } catch (err) {
      setError(errorMessage(err, "Purchase failed"));
    } finally {
      setBusy(null);
    }
  }

  const ownedCount = subjects.filter((s) => s.owned).length;

  return (
    <>
      <div className="card">
        <div className="card-title">
          Subjects <span className="pill teal">{ownedCount} purchased · 1 free</span>
        </div>
        <p className="section-desc">
          Buy subjects individually. Financial Reporting is included free — every other subject is {inr(1299)}.
        </p>
        {error && <div className="auth-error">{error}</div>}
        <div className="subject-grid">
          {subjects.map((s) => (
            <div className="subject-card purchase-card" key={s.id}>
              <div className="sc-head">
                <div className="sc-color" style={{ background: `linear-gradient(135deg, ${s.color}, ${s.color}88)` }} />
                <div>
                  <div className="sc-name">{s.name}</div>
                  <div className="sc-paper">{s.paper}</div>
                </div>
              </div>
              {s.owned ? (
                <span className="pill teal">{s.isFree ? "Free tier" : "Purchased"}</span>
              ) : (
                <button className="btn gold sm" onClick={() => buy(s.id)} disabled={busy === s.id}>
                  {busy === s.id ? "Processing…" : `Buy · ${inr(s.price)}`}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          Purchase history <span className="pill">{purchases.length} orders</span>
        </div>
        <div className="table-wrap" style={{ marginTop: 16 }}>
          {purchases.length === 0 ? (
            <div className="empty-state">No purchases yet.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Subject</th>
                  <th>Amount</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <tr key={p.id}>
                    <td>{p.orderId}</td>
                    <td>{p.subject?.name ?? p.subjectId}</td>
                    <td>{inr(p.amount)}</td>
                    <td>{formatDate(p.date)}</td>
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
