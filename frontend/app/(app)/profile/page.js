"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { Avatar } from "@/components/ui";
import PasswordForm from "@/components/PasswordForm";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import api, { errorMessage } from "@/lib/api";
import useApi from "@/lib/useApi";
import { formatDate } from "@/lib/utils";

// Shrinks a chosen image to 256x256 so it is small enough to store
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height); // crop to a square from the centre
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const { data: dash } = useApi("/dashboard");
  const fileRef = useRef(null);
  const makeInitial = (u) => ({
    name: u.name || "",
    username: u.username || "",
    email: u.email || "",
    jobTitle: u.jobTitle || "Developer",
    bio: u.bio || "",
    avatar: u.avatar || "",
  });
  const [form, setForm] = useState(makeInitial(user));
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) setForm(makeInitial(user));
  }, [user, editing]);

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg({ type: "error", text: "Please choose an image file" });
    try {
      const resized = await resizeImage(file);
      setForm({ ...form, avatar: resized });
      setEditing(true);
    } catch {
      setMsg({ type: "error", text: "Could not process that image. Please try another file." });
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.username.trim() || !form.email.trim()) {
      return setMsg({ type: "error", text: "Name, username and email are required" });
    }
    setSaving(true);
    setMsg(null);
    try {
      const res = await api.put("/users/me", form);
      setUser(res.data.user);
      setEditing(false);
      setMsg({ type: "success", text: "Profile updated successfully" });
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setForm(makeInitial(user));
    setEditing(false);
    setMsg(null);
  };

  const stats = dash?.stats;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p>Manage your personal information.</p>
        </div>
        {!editing && <div className="actions"><button className="btn btn-primary" onClick={() => setEditing(true)}><Icon name="edit" size={15} />Edit Profile</button></div>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px minmax(0,1fr)", gap: 16, alignItems: "start" }} className="profile-grid">
        <div className="card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center", padding: "28px 18px" }}>
          <div style={{ position: "relative" }}>
            <Avatar user={{ ...user, avatar: form.avatar }} size={108} />
            <button className="round-btn" style={{ position: "absolute", right: 0, bottom: 0, background: "var(--accent)", color: "#fff", border: "3px solid var(--surface)" }}
              onClick={() => fileRef.current.click()} aria-label="Change profile picture">
              <Icon name="camera" size={15} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
          </div>
          <div style={{ fontSize: 18, fontWeight: 600, marginTop: 6 }}>{user.name}</div>
          <div className="muted">@{user.username}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            <span className="badge green">{user.jobTitle || "Developer"}</span>
            {user.accountRole === "admin" && <span className="badge amber">Admin</span>}
          </div>
          {stats && (
            <div style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3,1fr)", borderTop: "1px solid var(--border)", paddingTop: 14, marginTop: 8, fontSize: 12 }} className="muted">
              <div><div style={{ fontSize: 18, color: "var(--text)" }}>{stats.totalProjects}</div>Projects</div>
              <div><div style={{ fontSize: 18, color: "var(--text)" }}>{stats.totalTasks}</div>Tasks</div>
              <div><div style={{ fontSize: 18, color: "var(--text)" }}>{stats.totalBugs}</div>Bugs</div>
            </div>
          )}
          <div className="muted" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
            <Icon name="cal" size={13} />Member since {formatDate(user.createdAt, true)}
          </div>
          {form.avatar && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setForm({ ...form, avatar: "" }); setEditing(true); }}>Remove photo</button>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <form className="card" onSubmit={save} noValidate>
            <div className="card-head"><h3>Personal Information</h3></div>
            {msg && <div className={`alert ${msg.type}`} style={{ marginBottom: 14 }}>{msg.text}</div>}
            <fieldset disabled={!editing} style={{ border: "none" }}>
              <div className="form-grid">
                <div className="field"><label>Full Name</label><input className="input" value={form.name} onChange={set("name")} /></div>
                <div className="field"><label>Username</label><input className="input" value={form.username} onChange={set("username")} /></div>
                <div className="field"><label>Email Address</label><input type="email" className="input" value={form.email} onChange={set("email")} /></div>
                <div className="field"><label>Job Title</label><input className="input" value={form.jobTitle} onChange={set("jobTitle")} placeholder="e.g. Full Stack Developer" /></div>
                <div className="field full"><label>Bio</label><textarea className="textarea" value={form.bio} onChange={set("bio")} maxLength={300} placeholder="A short line about you" /></div>
              </div>
            </fieldset>
            {editing && (
              <div className="form-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-outline" onClick={cancel}>Cancel</button>
                <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
              </div>
            )}
          </form>
          <PasswordForm />
        </div>
      </div>
      <style>{`@media (max-width: 900px) { .profile-grid { grid-template-columns: 1fr !important; } }`}</style>
    </>
  );
}
