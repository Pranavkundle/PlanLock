import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import PlanNew from "./pages/PlanNew";
import PlanDetail from "./pages/PlanDetail";
import Receipt from "./pages/Receipt";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/plans/new" element={<PlanNew />} />
        <Route path="/plans/:id" element={<PlanDetail />} />
        <Route path="/plans/:id/receipt" element={<Receipt />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
