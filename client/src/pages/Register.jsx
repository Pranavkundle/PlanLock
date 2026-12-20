import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "engineer" });
  const [error, setError] = useState("");
  if (user) return <Navigate to="/" replace />;

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      nav("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap card">
      <p className="kicker">PlanLock</p>
      <h1>Create account</h1>
      {error && <p className="flash">{error}</p>}
      <form onSubmit={onSubmit}>
        <label>Name</label>
        <input value={form.name} onChange={(e) => set("name", e.target.value)} required />
        <label>Email</label>
        <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
        <label>Password (min 8)</label>
        <input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required />
        <label>Role</label>
        <select value={form.role} onChange={(e) => set("role", e.target.value)}>
          <option value="engineer">Engineer</option>
          <option value="reviewer">Reviewer</option>
        </select>
        <div className="btn-row">
          <button className="btn primary" type="submit">
            Register
          </button>
          <Link to="/login">Back to sign in</Link>
        </div>
      </form>
    </div>
  );
}
