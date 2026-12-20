import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Badge } from "../status";

export default function Receipt() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/api/plans/${id}/receipt`)
      .then((d) => setReceipt(d.receipt))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="page flash">{error}</div>;
  if (!receipt) return <div className="page muted">Building receipt…</div>;

  return (
    <div className="page">
      <p className="kicker">Change receipt</p>
      <h1>{receipt.title}</h1>
      <p>
        <Badge status={receipt.status} /> · generated {new Date(receipt.generatedAt).toLocaleString()}
      </p>
      <p className="lede">{receipt.goal}</p>
      <Link to={`/plans/${id}`}>Back to plan</Link>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <section className="card">
          <h2>People</h2>
          <p>Author: {receipt.author?.name}</p>
          <p>Reviewer: {receipt.reviewer?.name || "—"}</p>
          <p className="muted">Approved {receipt.approvedAt ? new Date(receipt.approvedAt).toLocaleString() : "—"}</p>
          <p className="muted">Verified {receipt.verifiedAt ? new Date(receipt.verifiedAt).toLocaleString() : "—"}</p>
        </section>
        <section className="card">
          <h2>Drift</h2>
          <p>Status: {receipt.drift.status}</p>
          <p className="mono">Extra: {(receipt.drift.extraFiles || []).join(", ") || "none"}</p>
          {receipt.drift.acknowledgmentNote && <p>{receipt.drift.acknowledgmentNote}</p>}
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Files</h2>
        <p className="muted">Planned</p>
        <ul className="file-list">
          {receipt.plannedFiles.map((f) => (
            <li key={f.path}>{f.path}</li>
          ))}
        </ul>
        <p className="muted">Actual</p>
        <ul className="file-list">
          {(receipt.actualFiles || []).map((f) => (
            <li key={f.path}>{f.path}</li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Evidence</h2>
        {receipt.verification ? <p>{receipt.verification.summary}</p> : <p className="muted">None yet.</p>}
      </section>

      <p className="disclaimer">{receipt.disclaimer}</p>
    </div>
  );
}
