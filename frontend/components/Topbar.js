"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Icon from "./Icon";
import { Avatar } from "./ui";
import { timeAgo } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

const TYPE_ICON = {
  project: "folder",
  task: "check",
  bug: "bug",
  deadline: "clock",
  project_complete_prompt: "checkCircle",
};

export default function Topbar({ title, onMenu, notes, reloadNotes }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [openNotes, setOpenNotes] = useState(false);
  const [openUser, setOpenUser] = useState(false);
  const boxRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpenNotes(false);
      if (userRef.current && !userRef.current.contains(e.target)) setOpenUser(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const markAllRead = async () => {
    await api.patch("/users/me/notifications/read");
    reloadNotes();
  };

  const dismissOne = async (e, id) => {
    e.stopPropagation();
    e.preventDefault();
    await api.delete(`/users/me/notifications/${id}`);
    reloadNotes();
  };

  const openNote = async (n) => {
    if (!n.read) {
      api.patch(`/users/me/notifications/${n._id}/read`, { read: true }).then(reloadNotes).catch(() => {});
    }
    setOpenNotes(false);
    router.push(n.link || "/notifications");
  };

  const onSearch = (e) => {
    e.preventDefault();
    if (search.trim()) router.push(`/projects?search=${encodeURIComponent(search.trim())}`);
  };

  const items = notes?.items || [];
  const unread = notes?.unread || 0;

  return (
    <header className="topbar">
      <button className="round-btn menu-btn" onClick={onMenu} aria-label="Open menu">
        <Icon name="menu" size={17} />
      </button>

      <form className="search-pill" onSubmit={onSearch}>
        <Icon name="search" size={15} />
        <input placeholder="Search anything..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </form>

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
        {/* Notifications bell dropdown */}
        <div style={{ position: "relative" }} ref={boxRef}>
          <button
            className="round-btn"
            onClick={() => {
              setOpenNotes(!openNotes);
              setOpenUser(false);
              if (!openNotes) reloadNotes();
            }}
            aria-label="Notifications"
          >
            <Icon name="bell" size={16} />
            {unread > 0 && <span className="dot" style={{ background: "#ef5b5b", boxShadow: "0 0 8px rgba(239,91,91,0.7)" }} />}
          </button>
          {openNotes && (
            <div className="dropdown">
              <div className="dd-head">
                Notifications {unread > 0 && <span className="badge red" style={{ fontSize: 10 }}>{unread}</span>}
                {unread > 0 && (
                  <button className="btn btn-ghost btn-sm" style={{ marginLeft: "auto" }} onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight: 340, overflowY: "auto" }}>
                {items.length === 0 && <div className="dd-item muted">No notifications yet</div>}
                {items.slice(0, 8).map((n) => (
                  <div
                    key={n._id}
                    className={`dd-item ${n.read ? "" : "unread"}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => openNote(n)}
                  >
                    <span className={`icon-tile ${n.type === "bug" ? "red" : ""}`} style={{ width: 30, height: 30, flexShrink: 0 }}>
                      <Icon name={TYPE_ICON[n.type] || "bell"} size={14} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: n.read ? 500 : 600, fontSize: 12.5 }}>{n.title}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{n.message}</div>
                      <div className="dd-time">{timeAgo(n.createdAt)}</div>
                    </div>
                    <button className="btn-ghost btn-icon btn-sm" onClick={(e) => dismissOne(e, n._id)} aria-label="Dismiss notification">
                      <Icon name="x" size={13} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="dd-foot">
                <Link href="/notifications" onClick={() => setOpenNotes(false)} className="link">
                  View all notifications →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User avatar dropdown */}
        <div style={{ position: "relative" }} ref={userRef}>
          <button
            type="button"
            onClick={() => {
              setOpenUser(!openUser);
              setOpenNotes(false);
            }}
            aria-label="Account menu"
            style={{ display: "flex", alignItems: "center", borderRadius: "50%" }}
          >
            <Avatar user={user} />
          </button>
          {openUser && (
            <div className="dropdown" style={{ width: 220 }}>
              <div className="dd-head" style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                <span style={{ fontSize: 13.5 }}>{user?.name}</span>
                <span className="muted" style={{ fontSize: 11.5, fontWeight: 400 }}>{user?.email}</span>
              </div>
              <Link href="/profile" className="dd-item" onClick={() => setOpenUser(false)}>
                <Icon name="user" size={15} /> Profile
              </Link>
              <Link href="/settings" className="dd-item" onClick={() => setOpenUser(false)}>
                <Icon name="settings" size={15} /> Settings
              </Link>
              {user?.accountRole === "admin" && (
                <Link href="/admin" className="dd-item" onClick={() => setOpenUser(false)}>
                  <Icon name="shield" size={15} style={{ color: "#f0b84b" }} /> Admin Dashboard
                </Link>
              )}
              <button
                className="dd-item"
                style={{ width: "100%", textAlign: "left", color: "#f27777" }}
                onClick={() => {
                  setOpenUser(false);
                  logout();
                }}
              >
                <Icon name="logout" size={15} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
