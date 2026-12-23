"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Badge, Loader, EmptyState, Progress, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { PROJECT_STATUSES, PROJECT_CATEGORIES, formatDate } from "@/lib/utils";

const ACCENT_BY_STATUS = {
  Completed: "#39e875",
  "In Progress": "#6aa5ff",
  "On Hold": "#f0b84b",
  Planning: "#b79cff",
};

export default function MyAssignedProjectsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const query = new URLSearchParams({ search, status, category }).toString();
  const { data, loading, error, reload } = useApi(`/projects/assigned?${query}`);
  const { data: mapData } = useApi("/teams/members-map");
  const projects = data?.projects || [];
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};

  const toggleProjectMember = async (proj, userId) => {
    setActionError("");
    const current = (proj.assignedMembers || []).map((m) => String(m._id || m));
    const next = current.includes(String(userId)) ? current.filter((id) => id !== String(userId)) : [...current, String(userId)];
    const tid = proj.team?._id || proj.team || (allTeams.length === 1 ? allTeams[0]._id : "");
    try {
      await api.put(`/projects/${proj._id}`, { team: tid || undefined, assignedMembers: next });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.delete(`/projects/${toDelete._id}`);
      setToDelete(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My Assigned Projects</h1>
          <p>Projects assigned to you{data?.isOwnerView ? " and all assigned projects in your teams" : ""}.</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="input-icon">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search assigned projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All Status</option>
          {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="All">All Categories</option>
          {PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>{projects.length} project{projects.length !== 1 && "s"}</span>
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      {loading && !data ? <Loader /> : error ? <PageLoaderError error={error} onRetry={reload} /> : projects.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="folder"
            title="No assigned projects yet"
            text="When a project is assigned to team members, it will appear here."
          />
        </div>
      ) : (
        <div className="grid-3">
          {projects.map((p) => (
            <div key={p._id} className="project-card" style={{ "--card-accent": ACCENT_BY_STATUS[p.status] || "#39e875" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span className="kpi-icon green" style={{ width: 42, height: 42, borderRadius: 10 }}>
                  <Icon name="folder" size={19} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <Link href={`/projects/${p._id}`} style={{ fontSize: 16, fontWeight: 600, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {p.name}
                  </Link>
                  <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <Badge value={p.status} />
                    <span className="muted" style={{ fontSize: 11.5 }}>{p.category}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                {(p.assignedMembers || []).map((m) => (
                  <span key={m._id} className="badge green" style={{ fontSize: 11 }}>{m.name}</span>
                ))}
              </div>

              {p.canManage && (() => {
                const tid = p.team?._id || p.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                const list = tid ? (membersByTeam[String(tid)] || []) : [];
                return list.length > 0 ? (
                  <select
                    className="select"
                    style={{ height: 32, fontSize: 12 }}
                    value=""
                    onChange={(e) => { if (e.target.value) toggleProjectMember(p, e.target.value); }}
                    aria-label="Add or remove assigned member"
                  >
                    <option value="">Change assigned members...</option>
                    {list.map((m) => {
                      const has = (p.assignedMembers || []).some((x) => String(x._id || x) === String(m._id));
                      return (
                        <option key={m._id} value={m._id}>
                          {has ? "✓ " : "+ "}{m.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                        </option>
                      );
                    })}
                  </select>
                ) : null;
              })()}

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                <span className="muted">Progress</span>
                <b style={{ color: p.progress === 100 ? "var(--neon)" : "var(--text)" }}>{p.progress}%</b>
              </div>
              <Progress value={p.progress} />

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }} className="muted">
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}><Icon name="check" size={13} />{p.completedTasks}/{p.totalTasks} tasks</span>
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}><Icon name="cal" size={13} />Due {formatDate(p.deadline)}</span>
              </div>

              <div style={{ display: "flex", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
                <Link href={`/projects/${p._id}`} className="btn btn-outline btn-sm" style={{ flex: 1 }}><Icon name="eye" size={14} />View</Link>
                {p.canManage && (
                  <>
                    <Link href={`/projects/${p._id}/edit`} className="btn btn-outline btn-sm" style={{ flex: 1 }}><Icon name="edit" size={14} />Edit</Link>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => setToDelete(p)} aria-label="Delete project"><Icon name="trash" size={14} /></button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete project?"
        text={`“${toDelete?.name}” and all of its tasks and bug reports will be permanently deleted.`}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
