import { useEffect, useState, type ReactNode } from "react";
import HomePage from "./pages/HomePage";
import LiveDoctorPortal from "./pages/LiveDoctorPortal";
import AdminPortal from "./pages/AdminPortal";
import LiveAuthPage from "./pages/LiveAuthPage";
import { AmbientMeshBackground, CursorGlow } from "./components/InteractiveEffects";
import type { User } from "./types/models";
import "./portal-theme.css";
import { getMe, sessionUser } from "./services/api";

export type Page = "home" | "auth-doctor" | "auth-admin" | "doctor" | "admin";
type Theme = "light" | "dark";

function PortalShell({ children, theme, onToggleTheme }: { children: ReactNode; theme: Theme; onToggleTheme: () => void }) {
  return (
    <div className="portal-shell" data-theme={theme}>
      <AmbientMeshBackground variant={theme} />
      <CursorGlow variant={theme} />
      <div className="portal-shell-content">{children}</div>
      <button
        type="button"
        className="portal-theme-toggle"
        onClick={onToggleTheme}
        aria-label={theme === "light" ? "Bật giao diện tối" : "Bật giao diện sáng"}
        title={theme === "light" ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng"}
      >
        <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
        <span>{theme === "light" ? "Giao diện tối" : "Giao diện sáng"}</span>
      </button>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    try { return window.localStorage.getItem("neurascan-portal-theme-v2") === "light" ? "light" : "dark"; }
    catch { return "dark"; }
  });

  useEffect(() => {
    try { window.localStorage.setItem("neurascan-portal-theme-v2", theme); } catch { /* Storage may be unavailable. */ }
  }, [theme]);

  function handleLogin(user: User) {
    setCurrentUser(user);
    setPage(user.role === "admin" ? "admin" : "doctor");
  }

  function handleLogout() {
    setCurrentUser(null);
    setPage("home");
  }

  const toggleTheme = () => setTheme(value => value === "light" ? "dark" : "light");

  const [checking, setChecking] = useState(true);

  useEffect(() => {
  getMe()
      .then(me => handleLogin(sessionUser(me.name, me.fullName, me.isAdmin ? "admin" : "doctor")))
      .catch(() => {}) // not logged in
      .finally(() => setChecking(false));
  }, []);

  if (checking) return null;

  if (page === "auth-doctor") return <LiveAuthPage role="doctor" theme={theme} onToggleTheme={toggleTheme} onLogin={handleLogin} onBack={() => setPage("home")} />;
  if (page === "auth-admin") return <LiveAuthPage role="admin" theme={theme} onToggleTheme={toggleTheme} onLogin={handleLogin} onBack={() => setPage("home")} />;
  if (page === "doctor" && currentUser) return <PortalShell theme={theme} onToggleTheme={toggleTheme}><LiveDoctorPortal user={currentUser} onBack={handleLogout} /></PortalShell>;
  if (page === "admin" && currentUser) return <PortalShell theme={theme} onToggleTheme={toggleTheme}><AdminPortal user={currentUser} onBack={handleLogout} /></PortalShell>;
  return <HomePage onNavigate={setPage} theme={theme} onToggleTheme={toggleTheme} />;
}
