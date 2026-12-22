import { useEffect, useState } from "react";
import { fetchUsers } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { AdminUser } from "../../types";
import { formatDate, initials } from "../../lib/format";

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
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
              <th>Subjects</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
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
                <td>{u.purchasedSubjects}</td>
                <td>{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
