import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Badge } from "../status";

export default function PlanDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [actual, setActual] = useState("");
  const [ack, setAck] = useState("");
  const [summary, setSummary] = useState("");
  const [outcome, setOutcome] = useState("login returns 401 on bad token");
  const [taskTitle, setTaskTitle] = useState("");

  async function refresh() {
    const data = await api(`/api/plans/${id}`);
    setPack(data);
    if (data.plan.actualFiles?.length) {
      setActual(data.plan.actualFiles.map((f) => f.path).join("\n"));
    } else {
      setActual(data.plan.plannedFiles.map((f) => f.path).join("\n"));
    }
  }

  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, [id]);

  async function run(fn) {
    setError("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!pack) return <div className="page muted">{error || "Loading plan…"}</div>;
  const { plan, tasks, verifications, audit } = pack;
  const isAuthor = String(plan.author._id || plan.author.id) === String(user.id);
  const isReviewer = user.role === "reviewer";

  return (
    <div className="page">
      <p className="kicker">{plan.repos?.join(" · ")}</p>
      <h1>{plan.title}</h1>
      <p>
        <Badge status={plan.status} /> <span className="muted">risk {plan.risk}</span> · author{" "}
        {plan.author.name}
      </p>
      <p className="lede">{plan.goal}</p>
      {plan.reviewComment && (
        <p className="muted">
          Reviewer note: {plan.reviewComment}
        </p>
      )}
      {error && <p className="flash">{error}</p>}

      <DriftBanner drift={plan.drift} />

      <div className="btn-row">
        {isAuthor && (plan.status === "draft" || plan.status === "changes_requested") && (
          <button className="btn primary" onClick={() => run(() => api(`/api/plans/${id}/submit`, { method: "POST" }))}>
            Submit for review
          </button>
        )}
        {isReviewer && !isAuthor && plan.status === "in_review" && (
          <>
            <button
              className="btn primary"
              onClick={() => run(() => api(`/api/plans/${id}/review`, { method: "POST", body: { decision: "approve" } }))}
            >
              Approve
            </button>
            <button
              className="btn"
              onClick={() =>
                run(() =>
                  api(`/api/plans/${id}/review`, {
                    method: "POST",
                    body: { decision: "changes_requested", comment },
                  })
                )
              }
            >
              Request changes
            </button>
            <button
              className="btn danger"
              onClick={() =>
                run(() => api(`/api/plans/${id}/review`, { method: "POST", body: { decision: "reject", comment } }))
              }
            >
              Reject
            </button>
          </>
        )}
        {isAuthor && plan.status === "approved" && (
          <button className="btn primary" onClick={() => run(() => api(`/api/plans/${id}/start`, { method: "POST" }))}>
            Start implementation
          </button>
        )}
        {isReviewer && !isAuthor && plan.status === "pending_verification" && (
          <button className="btn primary" onClick={() => run(() => api(`/api/plans/${id}/verify`, { method: "POST" }))}>
            Mark verified
          </button>
        )}
        <Link className="btn" to={`/plans/${id}/receipt`}>
          Change receipt
        </Link>
      </div>

      {isReviewer && plan.status === "in_review" && (
        <>
          <label>Review comment (required for reject / changes)</label>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} />
        </>
      )}

      <div className="grid-2" style={{ marginTop: 20 }}>
        <section className="card">
          <h2>Approved scope</h2>
          <ul className="file-list">
            {plan.plannedFiles.map((f) => (
              <li key={f.path}>
                {f.path}
                {f.reason ? <span className="muted"> — {f.reason}</span> : null}
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Actual files</h2>
          {plan.actualFiles?.length ? (
            <ul className="file-list">
              {plan.actualFiles.map((f) => (
                <li key={f.path}>{f.path}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">Not reported yet.</p>
          )}
          {isAuthor && (plan.status === "in_progress" || plan.status === "pending_verification") && (
            <>
              <label>One path per line</label>
              <textarea className="mono" value={actual} onChange={(e) => setActual(e.target.value)} />
              <button
                className="btn"
                onClick={() =>
                  run(() =>
                    api(`/api/plans/${id}/actual-files`, {
                      method: "PUT",
                      body: {
                        files: actual
                          .split("\n")
                          .map((p) => p.trim())
                          .filter(Boolean)
                          .map((path) => ({ path, action: "modified" })),
                      },
                    })
                  )
                }
              >
                Compare with approved scope
              </button>
            </>
          )}
        </section>
      </div>

      {plan.drift.status === "detected" && (isAuthor || isReviewer) && (
        <section className="card" style={{ marginTop: 16 }}>
          <h2>Acknowledge drift</h2>
          <p className="muted">Verification is blocked until extra files are explained.</p>
          <textarea value={ack} onChange={(e) => setAck(e.target.value)} placeholder="Why these files were necessary (min 20 chars)" />
          <div className="btn-row">
            <button
              className="btn"
              onClick={() =>
                run(() => api(`/api/plans/${id}/drift/acknowledge`, { method: "POST", body: { note: ack } }))
              }
            >
              Acknowledge extra files
            </button>
          </div>
        </section>
      )}

      <div className="grid-2" style={{ marginTop: 16 }}>
        <section className="card">
          <h2>Tasks</h2>
          {tasks.map((t) => (
            <label key={t._id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={t.done}
                disabled={!isAuthor}
                onChange={() =>
                  run(() =>
                    api(`/api/plans/${id}/tasks/${t._id}`, { method: "PATCH", body: { done: !t.done } })
                  )
                }
                style={{ width: 18 }}
              />
              {t.title}
            </label>
          ))}
          {isAuthor && (
            <div className="btn-row">
              <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New task" />
              <button
                className="btn"
                onClick={() =>
                  run(async () => {
                    await api(`/api/plans/${id}/tasks`, { method: "POST", body: { title: taskTitle } });
                    setTaskTitle("");
                  })
                }
              >
                Add
              </button>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Verification evidence</h2>
          {verifications.map((v) => (
            <div key={v._id}>
              <p>{v.summary}</p>
              <ul>
                {v.outcomes.map((o, i) => (
                  <li key={i} className="muted">
                    {o.result} — {o.item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {isAuthor && (plan.status === "in_progress" || plan.status === "pending_verification") && (
            <>
              <label>What did you test?</label>
              <textarea value={summary} onChange={(e) => setSummary(e.target.value)} />
              <label>Primary outcome</label>
              <input value={outcome} onChange={(e) => setOutcome(e.target.value)} />
              <button
                className="btn primary"
                onClick={() =>
                  run(() =>
                    api(`/api/plans/${id}/verifications`, {
                      method: "POST",
                      body: {
                        summary,
                        outcomes: [{ item: outcome, result: "pass" }],
                        aiUsage: [
                          {
                            tool: "Code0",
                            task: "Reviewed planned file list vs implementation",
                            independentlyVerified: true,
                            notes: "Checked paths against source files locally.",
                          },
                        ],
                      },
                    })
                  )
                }
              >
                Submit evidence
              </button>
            </>
          )}
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Audit timeline</h2>
        <ul className="timeline">
          {audit.map((e) => (
            <li key={e._id}>
              <b>{e.action}</b> · {e.actor?.name || "system"} · {new Date(e.createdAt).toLocaleString()}
            </li>
          ))}
        </ul>
      </section>

      <p className="disclaimer">
        PlanLock records whether implementation stayed inside approved file scope and whether evidence
        was captured. It does not establish that the change is correct or secure.
      </p>
    </div>
  );
}

function DriftBanner({ drift }) {
  const status = drift?.status || "unknown";
  return (
    <div className={`banner ${status}`}>
      {status === "unknown" && <strong>Scope not compared yet.</strong>}
      {status === "none" && <strong>No extra files. Implementation is inside approved scope.</strong>}
      {status === "detected" && (
        <>
          <strong>Scope drift detected.</strong>
          <p>Extra files (not approved): {drift.extraFiles.join(", ") || "—"}</p>
        </>
      )}
      {status === "acknowledged" && (
        <>
          <strong>Drift acknowledged.</strong>
          <p className="muted">{drift.acknowledgmentNote}</p>
        </>
      )}
      {drift?.missingFiles?.length ? (
        <p className="muted">Planned but not touched: {drift.missingFiles.join(", ")}</p>
      ) : null}
    </div>
  );
}
