import { useEffect, useState } from "react";
import { fetchAdminPurchases } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { AdminPurchase } from "../../types";
import { formatDateTime, inr } from "../../lib/format";

export default function AdminPurchases() {
  const [purchases, setPurchases] = useState<AdminPurchase[]>([]);
  const [revenue, setRevenue] = useState(0);
  const [profit, setProfit] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminPurchases()
      .then((d) => {
        setPurchases(d.purchases);
        setRevenue(d.revenue);
        setProfit(d.profit);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="empty-state">{error}</div>;

  return (
    <>
      <div className="stat-grid">
        <div className="stat gold"><div className="val">{inr(revenue)}</div><div className="lbl">Total revenue</div></div>
        <div className="stat violet"><div className="val">{inr(profit)}</div><div className="lbl">Estimated profit</div></div>
        <div className="stat"><div className="val">{purchases.length}</div><div className="lbl">Orders</div></div>
      </div>

      <div className="card">
        <div className="card-title">Orders</div>
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Student</th>
                <th>Subject</th>
                <th>Amount</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {purchases.length === 0 ? (
                <tr><td colSpan={5} className="empty-state">No orders yet.</td></tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id}>
                    <td>{p.orderId}</td>
                    <td>{p.user.name}</td>
                    <td>{p.subject.name}</td>
                    <td>{inr(p.amount)}</td>
                    <td>{formatDateTime(p.date)}</td>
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
