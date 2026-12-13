import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bot,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Repeat,
  Settings,
  Sun,
  TrendingUp,
  Trophy,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { notificationService } from "../../services/index";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Manage",
    items: [
      { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
      { to: "/categories", label: "Categories", icon: FolderKanban },
      { to: "/budgets", label: "Budgets", icon: Wallet },
      { to: "/savings-goals", label: "Savings goals", icon: PiggyBank },
      { to: "/recurring", label: "Recurring", icon: Repeat },
      { to: "/subscriptions", label: "Subscriptions", icon: CreditCard },
      { to: "/challenges", label: "Challenges", icon: Trophy },
    ],
  },
  {
    label: "Insights",
    items: [
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/reports", label: "Reports & exports", icon: TrendingUp },
      { to: "/assistant", label: "AI assistant", icon: Bot },
      { to: "/notifications", label: "Notifications", icon: Bell, count: true },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/profile", label: "Profile", icon: User },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

function SidebarContent({ user, unreadCount, onNavigate, onLogout }) {
  return (
    <div className="app-sidebar-inner">
      <Link to="/dashboard" onClick={onNavigate} className="app-brand">
        <span className="app-brand-mark">
          <TrendingUp aria-hidden="true" size={19} />
        </span>
        <span>
          <span className="app-brand-title">EXPENSIO</span>
          <span className="app-brand-caption">SMART FINANCE</span>
        </span>
      </Link>

      <Link to="/transactions/new" onClick={onNavigate} className="app-sidebar-cta">
        <Plus size={16} aria-hidden="true" />
        Add transaction
      </Link>

      <nav className="app-nav" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="app-nav-section">{group.label}</p>
            {group.items.map(({ to, label, icon: Icon, count }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onNavigate}
                className={({ isActive }) => `app-nav-link${isActive ? " active" : ""}`}
              >
                <span className="app-nav-link-main">
                  <Icon aria-hidden="true" />
                  {label}
                </span>
                {count && unreadCount > 0 ? (
                  <span className="app-nav-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="app-sidebar-user">
        <span className="app-avatar">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" />
          ) : (
            user?.name?.[0]?.toUpperCase() || "U"
          )}
        </span>
        <div className="app-user-meta">
          <p className="app-user-name">{user?.name || "Your account"}</p>
          <p className="app-user-email">{user?.email}</p>
        </div>
        <button
          type="button"
          className="app-logout"
          onClick={onLogout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnread = useCallback(() => {
    notificationService
      .list({ unreadOnly: true })
      .then((res) => setUnreadCount(res.unreadCount || 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchUnread();
  }, [fetchUnread, location.pathname]);

  useEffect(() => {
    window.addEventListener("notifications:refresh", fetchUnread);
    return () => window.removeEventListener("notifications:refresh", fetchUnread);
  }, [fetchUnread]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const sidebarProps = {
    user,
    unreadCount,
    onNavigate: () => setMobileOpen(false),
    onLogout: handleLogout,
  };

  return (
    <div className="app-shell">
      {mobileOpen ? (
        <button
          type="button"
          className="app-mobile-scrim"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside className={`app-sidebar${mobileOpen ? " is-open" : ""}`}>
        <SidebarContent {...sidebarProps} />
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="app-icon-button app-mobile-menu"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <p className="app-topbar-label">
              Personal workspace <span aria-hidden="true">·</span>{" "}
              {user?.currency || "INR"}
            </p>
          </div>

          <div className="app-topbar-actions">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="app-icon-button"
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              {theme === "dark" ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
            </button>
            <Link
              to="/notifications"
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              className="app-icon-button"
            >
              <Bell size={16} aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="app-nav-count absolute -right-1 -top-1">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>
            <Link to="/profile" className="app-topbar-profile">
              <span className="app-avatar">
                {user?.name?.[0]?.toUpperCase() || "U"}
              </span>
              <span className="hidden sm:inline">
                {user?.name?.split(" ")[0] || "Account"}
              </span>
            </Link>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>EXPENSIO · Personal finance, with clarity.</span>
          <span>E_SHAWN PROJECTS</span>
        </footer>
      </div>
    </div>
  );
}
