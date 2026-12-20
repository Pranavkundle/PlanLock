import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("engineer@planlock.dev");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      nav("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-wrap card">
      <p className="kicker">PlanLock</p>
      <h1>Sign in</h1>
      <p className="lede">Demo accounts after seed: engineer@planlock.dev and reviewer@planlock.dev (password123).</p>
      {error && <p className="flash">{error}</p>}
      <form onSubmit={onSubmit}>
        <label>Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        <label>Password</label>
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        <div className="btn-row">
          <button className="btn primary" type="submit">
            Enter
          </button>
          <Link to="/register">Create account</Link>
        </div>
      </form>
    </div>
  );
}
