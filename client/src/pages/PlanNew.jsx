import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

const emptyFile = { path: "", reason: "" };

export default function PlanNew() {
  const nav = useNavigate();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    goal: "",
    risk: "medium",
    repos: "planlock/server",
    plannedFiles: [{ path: "server/src/middleware/auth.js", reason: "Token handling" }],
    tasks: "Write API tests\nVerify 401 body in the client",
  });

  function setFile(i, key, value) {
    const plannedFiles = form.plannedFiles.slice();
    plannedFiles[i] = { ...plannedFiles[i], [key]: value };
    setForm({ ...form, plannedFiles });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/api/plans", {
        method: "POST",
        body: {
          title: form.title,
          goal: form.goal,
          risk: form.risk,
          repos: form.repos.split(",").map((r) => r.trim()).filter(Boolean),
          plannedFiles: form.plannedFiles.filter((f) => f.path.trim()),
          tasks: form.tasks
            .split("\n")
            .map((t) => t.trim())
            .filter(Boolean),
        },
      });
      nav(`/plans/${data.plan._id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <p className="kicker">New plan</p>
      <h1>Declare the files before anyone writes code.</h1>
      {error && <p className="flash">{error}</p>}
      <form className="card" onSubmit={onSubmit}>
        <label>Title</label>
        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <label>Goal</label>
        <textarea value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} required />
        <label>Risk</label>
        <select value={form.risk} onChange={(e) => setForm({ ...form, risk: e.target.value })}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <label>Repositories (comma separated)</label>
        <input value={form.repos} onChange={(e) => setForm({ ...form, repos: e.target.value })} />

        <label>Planned files (approved scope)</label>
        {form.plannedFiles.map((f, i) => (
          <div key={i} className="grid-2" style={{ marginBottom: 8 }}>
            <input
              className="mono"
              placeholder="path/to/file.js"
              value={f.path}
              onChange={(e) => setFile(i, "path", e.target.value)}
            />
            <input placeholder="why this file" value={f.reason} onChange={(e) => setFile(i, "reason", e.target.value)} />
          </div>
        ))}
        <button
          type="button"
          className="btn"
          onClick={() => setForm({ ...form, plannedFiles: [...form.plannedFiles, emptyFile] })}
        >
          Add file
        </button>

        <label>Tasks (one per line)</label>
        <textarea value={form.tasks} onChange={(e) => setForm({ ...form, tasks: e.target.value })} />

        <div className="btn-row">
          <button className="btn primary" type="submit">
            Save draft
          </button>
        </div>
      </form>
    </div>
  );
}
