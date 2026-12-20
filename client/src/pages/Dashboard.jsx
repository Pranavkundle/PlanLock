import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge } from "../status";
import { useAuth } from "../AuthContext";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/dashboard/stats")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="page flash">{error}</div>;
  if (!data) return <div className="page muted">Loading dashboard…</div>;

  const s = data.stats;
  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="kicker">Change accountability</p>
          <h1>Plans stay inside the files a reviewer approved.</h1>
          <p className="lede">
            PlanLock does not certify that code is correct. It records intent, human approval, scope
            drift, and verification evidence — the loop AI-assisted teams skip.
          </p>
        </div>
        <div className="card">
          <h2>Signed in as {user.role}</h2>
          <p className="muted">
            {user.role === "reviewer"
              ? "Approve, reject, or verify plans you did not author."
              : "Draft a plan, wait for review, then report the files you actually touched."}
          </p>
          <div className="btn-row">
            <Link className="btn primary" to="/plans/new">
              New change plan
            </Link>
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <b>{s.total}</b>
          <span>Plans</span>
        </div>
        <div className="stat">
          <b>{s.byStatus.in_review || 0}</b>
          <span>In review</span>
        </div>
        <div className="stat">
          <b>{s.driftDetected}</b>
          <span>Open scope drift</span>
        </div>
        <div className="stat">
          <b>{s.verifiedThisWeek}</b>
          <span>Verified (7 days)</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Review queue</h2>
          {!data.reviewQueue.length && <p className="muted">Nothing waiting.</p>}
          {data.reviewQueue.map((p) => (
            <Link key={p._id} className="row" to={`/plans/${p._id}`}>
              <span>{p.title}</span>
              <Badge status={p.status} />
            </Link>
          ))}
        </section>
        <section className="card">
          <h2>My open plans</h2>
          {!data.myOpen.length && <p className="muted">No open plans.</p>}
          {data.myOpen.map((p) => (
            <Link key={p._id} className="row" to={`/plans/${p._id}`}>
              <span>{p.title}</span>
              <Badge status={p.status} />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
