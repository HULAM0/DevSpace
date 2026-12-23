"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import PasswordForm from "@/components/PasswordForm";
import { useAuth } from "@/context/AuthContext";
import api, { errorMessage } from "@/lib/api";

const NOTIFICATION_OPTIONS = [
  { key: "inApp", title: "In-app notifications", text: "Show notifications in the DevSpace bell and notifications page" },
  { key: "deadlines", title: "Deadline reminders", text: "Remind me 7, 5, 3, and 1 day before a project or task is due" },
  { key: "projectUpdates", title: "Project updates", text: "Notify me when projects are created or completed" },
  { key: "taskUpdates", title: "Task completion alerts", text: "Notify me when tasks are completed" },
  { key: "bugUpdates", title: "Bug status updates", text: "Notify me when bugs are reported or change status" },
];

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const [prefs, setPrefs] = useState(user.notifications || {});
  const [msg, setMsg] = useState(null);

  const toggle = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      const res = await api.put("/users/me", { notifications: next });
      setUser(res.data.user);
      setMsg({ type: "success", text: "Notification preferences saved" });
    } catch (err) {
      setPrefs(prefs);
      setMsg({ type: "error", text: errorMessage(err) });
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Account, security and notification preferences.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3>Account Settings</h3><Link href="/profile" className="link">Edit profile →</Link></div>
        <div className="info-list">
          <div className="row"><span>Name</span><span>{user.name}</span></div>
          <div className="row"><span>Username</span><span>@{user.username}</span></div>
          <div className="row"><span>Email</span><span>{user.email}</span></div>
          <div className="row"><span>Account Role</span><span className="badge green">{user.accountRole === "admin" ? "Administrator" : "Developer"}</span></div>
        </div>
      </div>

      <PasswordForm />

      <div className="card">
        <div className="card-head"><h3>Notification Preferences</h3></div>
        {msg && <div className={`alert ${msg.type}`} style={{ marginBottom: 10 }}>{msg.text}</div>}
        {NOTIFICATION_OPTIONS.map((o) => (
          <div key={o.key} className="list-row">
            <div>
              <div style={{ fontWeight: 500 }}>{o.title}</div>
              <div className="muted" style={{ fontSize: 12 }}>{o.text}</div>
            </div>
            <button
              className={`switch ${prefs[o.key] ? "on" : ""}`}
              style={{ marginLeft: "auto" }}
              onClick={() => toggle(o.key)}
              role="switch"
              aria-checked={Boolean(prefs[o.key])}
              aria-label={o.title}
            />
          </div>
        ))}
      </div>

      <div className="card" style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span className="icon-tile red big"><Icon name="logout" size={20} /></span>
        <div>
          <div style={{ fontWeight: 600 }}>Log out</div>
          <div className="muted" style={{ fontSize: 13 }}>Sign out of DevSpace on this device.</div>
        </div>
        <button className="btn btn-danger" style={{ marginLeft: "auto" }} onClick={logout}>Logout</button>
      </div>
    </>
  );
}
