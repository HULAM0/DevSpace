"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Avatar, Badge, Loader, PageLoaderError, ConfirmDialog } from "@/components/ui";
import SendEmailModal from "@/components/SendEmailModal";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatDate, timeAgo } from "@/lib/utils";

export default function TeamDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { data, loading, error, reload } = useApi(`/teams/${id}`);
  const [tab, setTab] = useState("overview");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("junior");
  const [editForm, setEditForm] = useState({ name: "", description: "" });
  const [emailOpen, setEmailOpen] = useState(false);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const { team, myRole, isOwner, isSenior, members, projects, tasks, invitations, activities } = data;

  const sendInvite = async (e) => {
    e.preventDefault();
    const clean = inviteEmail.trim();
    if (!clean || !/^\S+@\S+\.\S+$/.test(clean)) {
      return showToast("Please enter a valid registered DevSpace email address.", "error", "Invalid Email");
    }
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`/teams/${id}/invite`, { email: clean, assignedTeamRole: inviteRole });
      setInviteEmail("");
      showToast("In-app invitation sent! The developer will see a popup in DevSpace.", "success", "Invitation Sent");
      reload();
    } catch (err) {
      const m = errorMessage(err);
      setMsg({ type: "error", text: m });
      showToast(m, "error", "Could Not Invite");
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (userId, nextRole) => {
    setBusy(true);
    setMsg(null);
    try {
      await api.patch(`/teams/${id}/members/${userId}/role`, { teamRole: nextRole });
      setMsg({ type: "success", text: `Role updated to ${nextRole === "senior" ? "Senior" : "Junior"}.` });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const removeMember = async (userId, name) => {
    setBusy(true);
    setMsg(null);
    try {
      await api.delete(`/teams/${id}/members/${userId}`);
      setMsg({ type: "success", text: `${name} removed from the team.` });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const leaveTeam = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`/teams/${id}/leave`);
      showToast(`You left “${team.name}”.`, "success", "Left Team");
      router.push("/teams");
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
      setLeaveConfirm(false);
      setBusy(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.put(`/teams/${id}`, {
        name: editForm.name || team.name,
        description: editForm.description !== "" ? editForm.description : team.description,
      });
      setMsg({ type: "success", text: "Team settings updated." });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link href="/teams" className="back-link"><Icon name="back" size={15} /> Back to Teams</Link>
      <div className="page-head">
        <span className="kpi-icon green" style={{ width: 50, height: 50, borderRadius: 13 }}><Icon name="users" size={24} /></span>
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {team.name}
            <Badge value={myRole === "senior" ? "Senior" : "Junior"} color={myRole === "senior" ? "amber" : "blue"} />
            {isOwner && <span className="badge green">Owner</span>}
          </h1>
          <p>{team.description || "Team collaboration workspace"}</p>
        </div>
        <div className="actions">
          {isSenior && (
            <>
              <button className="btn btn-outline" onClick={() => setEmailOpen(true)}><Icon name="mail" size={15} /> Send Email</button>
              <Link href={`/projects/new?team=${id}`} className="btn btn-primary"><Icon name="plus" size={15} /> New Team Project</Link>
            </>
          )}
          {!isOwner && (
            <button className="btn btn-danger" onClick={() => setLeaveConfirm(true)} disabled={busy}>
              <Icon name="logout" size={15} /> Leave Team
            </button>
          )}
        </div>
      </div>

      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {["overview", "members", "projects", "tasks", "activity", ...(isOwner ? ["settings"] : [])].map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)} style={{ textTransform: "capitalize" }}>
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="grid-4">
            <div className="kpi-card"><span className="kpi-icon green"><Icon name="users" size={20} /></span><div><div className="kpi-label">Members</div><div className="kpi-value">{members.length}</div></div></div>
            <div className="kpi-card"><span className="kpi-icon blue"><Icon name="folder" size={20} /></span><div><div className="kpi-label">Team Projects</div><div className="kpi-value">{projects.length}</div></div></div>
            <div className="kpi-card"><span className="kpi-icon amber"><Icon name="check" size={20} /></span><div><div className="kpi-label">Team Tasks</div><div className="kpi-value">{tasks.length}</div></div></div>
            <div className="kpi-card"><span className="kpi-icon purple"><Icon name="mail" size={20} /></span><div><div className="kpi-label">Pending Invites</div><div className="kpi-value">{invitations.length}</div></div></div>
          </div>
          {isSenior && (
            <form className="card" onSubmit={sendInvite}>
              <div className="card-head"><h3>Invite Team Member by Gmail / Email</h3></div>
              <div className="toolbar">
                <input
                  type="email"
                  className="input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="Enter registered DevSpace email (e.g. user@gmail.com)"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <select className="select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  <option value="junior">Junior Developer</option>
                  <option value="senior">Senior Developer</option>
                </select>
                <button className="btn btn-primary" disabled={busy}>{busy ? "Sending..." : "Join Team"}</button>
              </div>
            </form>
          )}
        </div>
      )}

      {tab === "members" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {isSenior && (
            <form className="card" onSubmit={sendInvite}>
              <div className="card-head"><h3>Invite Registered Developer</h3></div>
              <div className="toolbar">
                <input
                  type="email"
                  className="input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="Enter registered DevSpace email..."
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
                <select className="select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
                  <option value="junior">Junior Developer</option>
                  <option value="senior">Senior Developer</option>
                </select>
                <button className="btn btn-primary" disabled={busy}>{busy ? "Sending..." : "Join Team"}</button>
              </div>
            </form>
          )}

          <div className="card">
            <div className="card-head"><h3>Team Members ({members.length})</h3></div>
            {members.map((m) => (
              <div key={m.membershipId} className="list-row" style={{ flexWrap: "wrap", gap: 12 }}>
                <Avatar user={m.user} size={38} />
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ fontWeight: 600 }}>{m.user.name} {m.isOwner && <span className="badge green" style={{ marginLeft: 6, fontSize: 10 }}>Owner</span>}</div>
                  <div className="muted" style={{ fontSize: 12 }}>@{m.user.username} • {m.user.email}</div>
                </div>
                <Badge value={m.teamRole === "senior" ? "Senior" : "Junior"} color={m.teamRole === "senior" ? "amber" : "blue"} />
                {isOwner && !m.isOwner && (
                  <div style={{ display: "flex", gap: 6 }}>
                    <select
                      className="select"
                      style={{ height: 32, fontSize: 12, width: 110 }}
                      value={m.teamRole}
                      onChange={(e) => changeRole(m.user._id, e.target.value)}
                    >
                      <option value="junior">Junior</option>
                      <option value="senior">Senior</option>
                    </select>
                    <button className="btn btn-danger btn-sm" onClick={() => removeMember(m.user._id, m.user.name)}>Remove</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {invitations.length > 0 && (
            <div className="card">
              <div className="card-head"><h3>Pending Invitations ({invitations.length})</h3></div>
              {invitations.map((inv) => (
                <div key={inv._id} className="list-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{inv.invitedUser?.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{inv.invitedUser?.email}</div>
                  </div>
                  <Badge value={inv.assignedTeamRole} />
                  <span className="badge amber">Pending</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "projects" && (
        <div className="card">
          <div className="card-head">
            <h3>Team Projects ({projects.length})</h3>
            {isSenior && <Link href={`/projects/new?team=${id}`} className="link">+ New Project</Link>}
          </div>
          {projects.length === 0 ? <p className="muted">No projects in this team yet.</p> : projects.map((p) => (
            <Link key={p._id} href={`/projects/${p._id}`} className="list-row">
              <span className="kpi-icon green" style={{ width: 34, height: 34, borderRadius: 9 }}><Icon name="folder" size={16} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>{p.category} • Due {formatDate(p.deadline)}</div>
              </div>
              <Badge value={p.status} />
            </Link>
          ))}
        </div>
      )}

      {tab === "tasks" && (
        <div className="card">
          <div className="card-head"><h3>Team Tasks ({tasks.length})</h3></div>
          {tasks.length === 0 ? <p className="muted">No tasks in this team yet.</p> : tasks.map((t) => (
            <Link key={t._id} href={`/tasks/${t._id}`} className="list-row">
              <span className="kpi-icon blue" style={{ width: 34, height: 34, borderRadius: 9 }}><Icon name="check" size={16} /></span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{t.title}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {t.project?.name} {t.assignedTo ? `• Assigned to ${t.assignedTo.name}` : "• Unassigned"}
                </div>
              </div>
              <Badge value={t.priority} />
              <Badge value={t.status} />
            </Link>
          ))}
        </div>
      )}

      {tab === "activity" && (
        <div className="card">
          <div className="card-head"><h3>Team Activity</h3></div>
          {activities.length === 0 ? <p className="muted">No activity recorded yet.</p> : activities.map((a) => (
            <div key={a._id} className="list-row">
              <span className="icon-tile" style={{ width: 30, height: 30 }}><Icon name="clock" size={14} /></span>
              <div style={{ flex: 1, fontSize: 13.5 }}><b>{a.owner?.name}</b> — {a.message}</div>
              <span className="muted" style={{ fontSize: 11.5 }}>{timeAgo(a.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && isOwner && (
        <form className="card" onSubmit={saveSettings}>
          <div className="card-head"><h3>Team Settings</h3></div>
          <div className="form-grid">
            <div className="field">
              <label>Team Name</label>
              <input className="input" defaultValue={team.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="field full">
              <label>Description</label>
              <textarea className="textarea" defaultValue={team.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            </div>
          </div>
          <div className="form-actions" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" disabled={busy}>Save Changes</button>
          </div>
        </form>
      )}

      <SendEmailModal
        open={emailOpen}
        onClose={() => setEmailOpen(false)}
        members={members}
        inviteLink={typeof window !== "undefined" && team.inviteCode ? `${window.location.origin}/teams/join/${team.inviteCode}` : ""}
        defaultSubject={`[${team.name}] Join our DevSpace Team`}
      />

      <ConfirmDialog
        open={leaveConfirm}
        title="Leave Team?"
        text="Are you sure you want to leave this team?"
        confirmLabel="Leave Team"
        busy={busy}
        onConfirm={leaveTeam}
        onCancel={() => setLeaveConfirm(false)}
      />
    </>
  );
}
