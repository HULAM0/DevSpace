"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Badge, Loader, EmptyState, PageLoaderError, ConfirmDialog } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function TeamsPage() {
  const { data, loading, error, reload } = useApi("/teams");
  const { data: invData, reload: reloadInv } = useApi("/invitations");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingTeam, setEditingTeam] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "" });
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const teams = data?.teams || [];
  const invitations = invData?.invitations || [];

  const createTeam = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setMsg({ type: "error", text: "Team name is required" });
    setBusy(true);
    setMsg(null);
    try {
      await api.post("/teams", form);
      setForm({ name: "", description: "" });
      setShowCreate(false);
      setMsg({ type: "success", text: "Team created! You are the Team Owner and Senior Developer." });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (t) => {
    setEditingTeam(t);
    setEditForm({ name: t.name, description: t.description || "" });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) return setMsg({ type: "error", text: "Team name cannot be empty" });
    setBusy(true);
    setMsg(null);
    try {
      await api.put(`/teams/${editingTeam._id}`, editForm);
      setEditingTeam(null);
      setMsg({ type: "success", text: "Team updated successfully." });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.delete(`/teams/${toDelete._id}`);
      setToDelete(null);
      setMsg({ type: "success", text: res.data.message });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  const respond = async (id, action) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.post(`/invitations/${id}/respond`, { action });
      setMsg({ type: "success", text: res.data.message });
      reloadInv();
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Teams</h1>
          <p>Create teams, invite developers, and collaborate as Senior or Junior Developers.</p>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Icon name="plus" size={16} /> Create Team
          </button>
        </div>
      </div>

      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className="card" style={{ borderColor: "rgba(57,232,117,0.35)" }}>
          <div className="card-head">
            <h3>Pending Team Invitations ({invitations.length})</h3>
          </div>
          {invitations.map((inv) => (
            <div key={inv._id} className="list-row" style={{ flexWrap: "wrap", gap: 12 }}>
              <span className="kpi-icon green" style={{ width: 40, height: 40, borderRadius: 10 }}>
                <Icon name="users" size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 600 }}>{inv.team?.name}</div>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  Invited by {inv.invitedBy?.name} as <Badge value={inv.assignedTeamRole} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => respond(inv._id, "reject")}>Reject</button>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => respond(inv._id, "accept")}>Accept</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Teams Grid */}
      {loading && !data ? <Loader /> : error ? (
        <PageLoaderError error={error} onRetry={reload} />
      ) : teams.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="users"
            title="No teams yet"
            text="Create a team to invite registered DevSpace developers, assign tasks, and review submissions."
            action={<button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}><Icon name="plus" size={14} /> Create First Team</button>}
          />
        </div>
      ) : (
        <div className="grid-3">
          {teams.map((t) => (
            <div key={t._id} className="project-card" style={{ "--card-accent": t.myRole === "senior" ? "#39e875" : "#6aa5ff" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span className="kpi-icon green" style={{ width: 42, height: 42, borderRadius: 10 }}>
                  <Icon name="users" size={19} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={`/teams/${t._id}`} style={{ fontSize: 16, fontWeight: 600, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {t.name}
                  </Link>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                    <Badge value={t.myRole === "senior" ? "Senior" : "Junior"} color={t.myRole === "senior" ? "amber" : "blue"} />
                    {t.isOwner && <span className="badge green">Owner</span>}
                  </div>
                </div>
                {t.isOwner && (
                  <div style={{ display: "flex", gap: 2 }}>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(t)} aria-label="Edit team" title="Edit team">
                      <Icon name="edit" size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" style={{ color: "#f27777" }} onClick={() => setToDelete(t)} aria-label="Delete team" title="Delete team">
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                )}
              </div>
              <p className="muted" style={{ fontSize: 13, minHeight: 38, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {t.description || "Collaborative software development team."}
              </p>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }} className="muted">
                <span>{t.memberCount} member{t.memberCount !== 1 && "s"} • {t.projectCount} project{t.projectCount !== 1 && "s"}</span>
                <span>{formatDate(t.createdAt, true)}</span>
              </div>
              <Link href={`/teams/${t._id}`} className="btn btn-outline btn-sm" style={{ marginTop: 4 }}>
                Open Team Workspace <Icon name="arrow" size={14} />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Create Team Modal */}
      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={createTeam}>
            <h3>Create New Team</h3>
            <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>You will automatically become the Team Owner and a Senior Developer in this team.</p>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>Team Name *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Web Platform Squad" />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this team working on?" />
            </div>
            <div className="form-actions" style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? "Creating..." : "Create Team"}</button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Team Modal */}
      {editingTeam && (
        <div className="modal-backdrop" onClick={() => setEditingTeam(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={saveEdit}>
            <h3>Edit Team</h3>
            <div className="field" style={{ marginBottom: 12, marginTop: 12 }}>
              <label>Team Name *</label>
              <input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea className="textarea" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            </div>
            <div className="form-actions" style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditingTeam(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save Changes"}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete team?"
        text={`“${toDelete?.name}” and its memberships and invitations will be permanently removed. Projects and tasks will stay safe as personal items.`}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
