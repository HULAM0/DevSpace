"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { LogoMark } from "./Logo";
import { Avatar } from "./ui";
import { useAuth } from "@/context/AuthContext";

const MAIN_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "grid" },
  { href: "/projects", label: "Projects", icon: "folder" },
  { href: "/tasks", label: "Tasks", icon: "check" },
  { href: "/bugs", label: "Bugs", icon: "bug" },
];

const COLLAB_NAV = [
  { href: "/teams", label: "Teams", icon: "users" },
  { href: "/my-projects", label: "My Assigned Projects", icon: "folder" },
  { href: "/my-tasks", label: "My Assigned Tasks", icon: "clipboard" },
  { href: "/my-bugs", label: "My Assigned Bugs", icon: "bug" },
  { href: "/reviews", label: "Review Submissions", icon: "checkCircle" },
  { href: "/team-activity", label: "Team Activity", icon: "clock" },
];

const PERSONAL_NAV = [
  { href: "/notifications", label: "Notifications", icon: "bell" },
  { href: "/profile", label: "Profile", icon: "user" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Admin Dashboard", icon: "shield", exact: true },
  { href: "/admin/users", label: "Manage Users", icon: "users" },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse, openBugs, unreadNotes = 0 }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const isAdmin = user?.accountRole === "admin";

  const renderLink = (item, gold = false) => {
    const active = item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(item.href + "/");
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`nav-link ${active ? "active" : ""}`}
        onClick={onClose}
        title={collapsed ? item.label : undefined}
      >
        <Icon name={item.icon} size={17} style={gold ? { color: active ? "#fff" : "#f0b84b" } : undefined} />
        <span className="nav-label">{item.label}</span>
        {item.label === "Bugs" && openBugs > 0 && !collapsed && <span className="nav-count">{openBugs}</span>}
        {item.label === "Notifications" && unreadNotes > 0 && !collapsed && <span className="nav-count">{unreadNotes}</span>}
      </Link>
    );
  };

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? "open" : ""} ${collapsed ? "collapsed" : ""}`}>
        <div className="brand">
          <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 9 }} onClick={onClose}>
            <LogoMark size={20} />
            <span className="brand-text" style={{ fontWeight: 700 }}>
              Dev<span style={{ color: "var(--neon)" }}>Space</span>
            </span>
          </Link>
          <button type="button" className="btn-icon menu-btn" style={{ marginLeft: "auto" }} onClick={onClose} aria-label="Close menu">
            <Icon name="x" />
          </button>
          {onToggleCollapse && (
            <button
              type="button"
              className="btn-ghost btn-icon btn-sm"
              style={{ marginLeft: "auto" }}
              onClick={onToggleCollapse}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <Icon name={collapsed ? "arrow" : "back"} size={14} />
            </button>
          )}
        </div>

        <nav style={{ overflowY: "auto", paddingRight: 2 }}>
          <div className="nav-section-label" style={{ paddingTop: 2 }}>Main</div>
          {MAIN_NAV.map((item) => renderLink(item))}

          <div className="nav-section-label">Collaboration</div>
          {COLLAB_NAV.map((item) => renderLink(item))}

          <div className="nav-section-label">Personal</div>
          {PERSONAL_NAV.map((item) => renderLink(item))}

          <div className="nav-section-label">Future</div>
          <Link href="/team-chat" className={`nav-link ${pathname === "/team-chat" ? "active" : ""}`} onClick={onClose} title={collapsed ? "Team Chat" : undefined}>
            <Icon name="message" size={17} />
            <span className="nav-label">Team Chat</span>
            {!collapsed && <span className="badge amber" style={{ marginLeft: "auto", fontSize: 9.5, padding: "1px 6px" }}>Soon</span>}
          </Link>

          {isAdmin && (
            <>
              <div className="nav-section-label">Admin</div>
              {ADMIN_NAV.map((item) => renderLink(item, true))}
            </>
          )}
        </nav>

        <div className="sidebar-bottom">
          <Link href="/profile" className="user-card" onClick={onClose}>
            <Avatar user={user} />
            <div className="user-card-meta" style={{ minWidth: 0 }}>
              <div className="name">{user?.name}</div>
              <div className="role">{user?.jobTitle || (isAdmin ? "Administrator" : "Developer")}</div>
            </div>
          </Link>
          <button className="nav-link" onClick={logout} style={{ width: "100%" }} title={collapsed ? "Logout" : undefined}>
            <Icon name="logout" size={17} />
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
