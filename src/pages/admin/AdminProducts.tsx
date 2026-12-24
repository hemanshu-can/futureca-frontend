import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createProduct, fetchProducts, updateProduct } from "../../api/admin";
import { errorMessage } from "../../api/client";
import type { AdminProduct } from "../../types";
import { inr } from "../../lib/format";

export default function AdminProducts() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState(0);

  // create form
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [short, setShort] = useState("");
  const [price, setPrice] = useState(1299);

  const load = useCallback(async () => {
    try {
      setProducts(await fetchProducts());
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await createProduct({ slug, name, short, price });
      setSlug("");
      setName("");
      setShort("");
      setPrice(1299);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggleActive(p: AdminProduct) {
    try {
      await updateProduct(p.id, { active: !p.active });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function savePrice(p: AdminProduct) {
    try {
      await updateProduct(p.id, { price: editPrice });
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggleFree(p: AdminProduct) {
    try {
      await updateProduct(p.id, { isFree: !p.isFree });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-title">
          Product catalogue <span className="pill">{products.length}</span>
        </div>
        {error && <div className="auth-error" style={{ marginTop: 12 }}>{error}</div>}
        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Paper</th>
                <th>Price</th>
                <th>Status</th>
                <th>Sold</th>
                <th>Modules</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="row">
                      <div className="sc-color" style={{ width: 22, height: 22, borderRadius: 6, background: p.color }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{p.name}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{p.id}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.paper}</td>
                  <td style={{ minWidth: 120 }}>
                    {editing === p.id ? (
                      <div className="row">
                        <input
                          className="field-input"
                          style={{ width: 90, padding: "6px 8px" }}
                          type="number"
                          value={editPrice}
                          onChange={(e) => setEditPrice(Number(e.target.value))}
                        />
                        <button className="btn primary sm" onClick={() => savePrice(p)}>Save</button>
                        <button className="btn sm" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="row">
                        <span>{p.isFree ? "Free" : inr(p.price)}</span>
                        {!p.isFree && (
                          <button
                            className="btn sm"
                            onClick={() => {
                              setEditing(p.id);
                              setEditPrice(p.price);
                            }}
                          >
                            Edit
                          </button>
                        )}
                        <button className="btn sm" onClick={() => toggleFree(p)}>
                          {p.isFree ? "Set paid" : "Make free"}
                        </button>
                      </div>
                    )}
                  </td>
                  <td>
                    {p.isFree ? (
                      <span className="pill teal">Free tier</span>
                    ) : p.active ? (
                      <span className="pill teal">Active</span>
                    ) : (
                      <span className="pill red">Inactive</span>
                    )}
                  </td>
                  <td>{p.unitsSold}</td>
                  <td>{p.modulesCount}</td>
                  <td>
                    <button className="btn sm" onClick={() => toggleActive(p)}>
                      {p.active ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Create new product</div>
        <form onSubmit={handleCreate} style={{ marginTop: 16, maxWidth: 480 }}>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label>Slug</label>
              <input className="field-input" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. idt" required pattern="[a-z0-9-]+" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Price (₹)</label>
              <input className="field-input" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} min={0} required />
            </div>
          </div>
          <div className="field">
            <label>Full name</label>
            <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Indirect Tax Laws" required />
          </div>
          <div className="field">
            <label>Short name</label>
            <input className="field-input" value={short} onChange={(e) => setShort(e.target.value)} placeholder="Indirect Tax" required />
          </div>
          <button className="btn primary" type="submit">Create product</button>
        </form>
      </div>
    </>
  );
}
