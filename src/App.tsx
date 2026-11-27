import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Grid2X2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Truck,
  UsersRound,
  Warehouse,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { api, session } from "./api";
import { Brand, ErrorMessage } from "./components/Common";
import { titleCase } from "./format";
import Login from "./pages/Login";
import ShuttleView from "./pages/Shuttle";
import UsersView from "./pages/Users";
import FloorView from "./pages/Warehouse";
import type { Floor, User } from "./types";
const DashboardView = lazy(() => import("./pages/Dashboard"));

export default function App() {
  const client = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [hasSession, setHasSession] = useState(Boolean(session.get()));
  const [toast, setToast] = useState("");
  const navigate = useNavigate();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/auth/me/"),
    enabled: hasSession,
    retry: false,
  });
  const floor = useQuery({
    queryKey: ["floor"],
    queryFn: () => api<Floor>("/warehouse/"),
    enabled: hasSession && !!user,
  });
  useEffect(() => {
    if (me.data) setUser(me.data);
  }, [me.data]);
  useEffect(() => {
    function expired() {
      setUser(null);
      setHasSession(false);
      client.clear();
      navigate("/login");
    }
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, [client, navigate]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  function changed(message: string) {
    setToast(message);
    void client.invalidateQueries();
  }
  async function logout() {
    try {
      await api("/auth/logout/", { method: "POST" });
    } catch (err) {
      setToast(
        err instanceof Error ? err.message : "Sign out failed. Please retry.",
      );
      return;
    }
    session.clear();
    setUser(null);
    setHasSession(false);
    client.clear();
    navigate("/login");
  }
  if (!hasSession)
    return (
      <Login
        onLogin={(value) => {
          client.clear();
          setUser(value);
          setHasSession(true);
        }}
      />
    );
  if (!user)
    return (
      <div className="initial-loading">
        <Brand />
        <p>Opening your workspace…</p>
        <ErrorMessage error={me.error} />
        <button
          className="button secondary"
          onClick={() => {
            session.clear();
            setHasSession(false);
            client.clear();
          }}
        >
          Back to sign in
        </button>
      </div>
    );
  const canAudit = ["admin", "auditor"].includes(user.role);
  const canOperate = ["admin", "technician"].includes(user.role);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">
          <span className="workspace-icon">
            <Warehouse size={19} />
          </span>
          <div>
            Warehouse 01<small>IIT Bombay</small>
          </div>
          <span className="workspace-tag">W1</span>
        </div>
        <span className="nav-caption">WORKSPACE</span>
        <nav aria-label="Main navigation">
          <NavLink to="/warehouse">
            <Grid2X2 size={19} />
            Warehouse map
          </NavLink>
          {canAudit && (
            <NavLink to="/dashboard">
              <LayoutDashboard size={19} />
              Audit dashboard
            </NavLink>
          )}
          <NavLink to="/shuttle">
            <Truck size={19} />
            Shuttle status
          </NavLink>
          {user.role === "admin" && (
            <>
              <span className="nav-caption admin-caption">ADMINISTRATION</span>
              <NavLink to="/users">
                <UsersRound size={19} />
                User management
              </NavLink>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="warehouse-note">
            <ShieldCheck size={21} />
            <strong>Precision in every move.</strong>
            <p>One shared view of your warehouse.</p>
          </div>
          <div className="sidebar-user">
            <span className="avatar">
              {(user.first_name || user.username)[0].toUpperCase()}
            </span>
            <div>
              <strong>{user.first_name || user.username}</strong>
              <small>{titleCase(user.role)}</small>
            </div>
            <button
              className="icon-button"
              aria-label="Sign out"
              onClick={logout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div>
            <span className="topbar-name">Warehouse workspace</span>
            <span className="topbar-divider">/</span>
            <span>Overview & operations</span>
          </div>
          <span className="role-label">
            <ShieldCheck size={15} />
            {titleCase(user.role)} access
          </span>
        </header>
        <main className="main-content">
          {floor.isError && (
            <div className="connection-warning">
              <ErrorMessage error={floor.error} />
              <button
                className="button secondary"
                onClick={() => void floor.refetch()}
              >
                Retry
              </button>
            </div>
          )}
          {floor.data ? (
            <Routes>
              <Route
                path="/warehouse"
                element={
                  <FloorView
                    floor={floor.data}
                    canOperate={canOperate}
                    onChange={changed}
                    connectionError={floor.isError}
                  />
                }
              />
              <Route
                path="/dashboard"
                element={
                  canAudit ? (
                    <Suspense fallback={<p>Loading insights…</p>}>
                      <DashboardView floor={floor.data} />
                    </Suspense>
                  ) : (
                    <Navigate to="/warehouse" replace />
                  )
                }
              />
              <Route path="/shuttle" element={<ShuttleView />} />
              <Route
                path="/users"
                element={
                  user.role === "admin" ? (
                    <UsersView onChange={changed} />
                  ) : (
                    <Navigate to="/warehouse" replace />
                  )
                }
              />
              <Route path="*" element={<Navigate to="/warehouse" replace />} />
            </Routes>
          ) : (
            <div className="initial-loading">
              <Warehouse size={38} />
              <p>Loading your warehouse…</p>
            </div>
          )}
          <footer className="main-footer">
            <span>AeonScan Warehouse</span>
            <span>All times in IST · Operations complete instantly</span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          <span>{toast}</span>
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
