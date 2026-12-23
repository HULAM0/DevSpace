"use client";
import { useState } from "react";
import api, { errorMessage } from "@/lib/api";

export default function PasswordForm() {
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!form.currentPassword || !form.newPassword) return setMsg({ type: "error", text: "Please fill in all fields" });
    if (form.newPassword.length < 8) return setMsg({ type: "error", text: "New password must be at least 8 characters" });
    if (form.newPassword !== form.confirmPassword) return setMsg({ type: "error", text: "New passwords do not match" });

    setSaving(true);
    try {
      await api.put("/users/me/password", form);
      setForm(empty);
      setMsg({ type: "success", text: "Password updated successfully" });
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="card-head"><h3>Change Password</h3></div>
      {msg && <div className={`alert ${msg.type}`} style={{ marginBottom: 14 }}>{msg.text}</div>}
      <div className="form-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
        <div className="field"><label>Current Password</label><input type="password" className="input" value={form.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" /></div>
        <div className="field"><label>New Password</label><input type="password" className="input" value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" /></div>
        <div className="field"><label>Confirm Password</label><input type="password" className="input" value={form.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" /></div>
      </div>
      <div className="form-actions" style={{ marginTop: 16 }}>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Updating..." : "Update Password"}</button>
      </div>
    </form>
  );
}
