"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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

function ProjectsContent() {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const query = new URLSearchParams({ search, status, category }).toString();
  const { data, loading, error, reload } = useApi(`/projects?${query}`);
  const { data: mapData } = useApi("/teams/members-map");
  const projects = data?.projects || [];
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};

  const assignMember = async (proj, userId) => {
    if (!userId) return;
    setActionError("");
    const tid = proj.team?._id || proj.team || (allTeams.length === 1 ? allTeams[0]._id : "");
    try {
      await api.put(`/projects/${proj._id}`, { team: tid || undefined, assignedMembers: [userId] });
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
          <h1>Projects</h1>
          <p>Unassigned projects ready to be worked on or assigned to team members.</p>
        </div>
        <div className="actions">
          <Link href="/projects/new" className="btn btn-primary"><Icon name="plus" size={16} />New Project</Link>
        </div>
      </div>

      <div className="toolbar">
        <div className="input-icon">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} />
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
            title={search || status !== "All" || category !== "All" ? "No projects match your filters" : "No projects yet"}
            text="Projects hold your tasks and bug reports."
            action={<Link href="/projects/new" className="btn btn-primary btn-sm"><Icon name="plus" size={14} />Create Project</Link>}
          />
        </div>
      ) : (
        <div className="grid-3">
          {projects.map((p) => (
            <div
              key={p._id}
              className="project-card"
              style={{ "--card-accent": ACCENT_BY_STATUS[p.status] || "#39e875" }}
            >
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

              <p className="muted" style={{ fontSize: 13, minHeight: 38, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {p.description || "No description provided."}
              </p>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                <span className="muted">Progress</span>
                <b style={{ color: p.progress === 100 ? "var(--neon)" : "var(--text)" }}>{p.progress}%</b>
              </div>
              <Progress value={p.progress} />

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }} className="muted">
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}><Icon name="check" size={13} />{p.completedTasks}/{p.totalTasks} tasks</span>
                <span style={{ display: "flex", gap: 5, alignItems: "center" }}><Icon name="cal" size={13} />Due {formatDate(p.deadline)}</span>
              </div>

              {p.canManage && (() => {
                const tid = p.team?._id || p.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                const list = tid ? (membersByTeam[String(tid)] || []) : [];
                return list.length > 0 ? (
                  <select
                    className="select"
                    style={{ height: 32, fontSize: 12 }}
                    defaultValue=""
                    onChange={(e) => assignMember(p, e.target.value)}
                    aria-label="Assign project to member"
                  >
                    <option value="">Assign to member...</option>
                    {list.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                      </option>
                    ))}
                  </select>
                ) : null;
              })()}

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

export default function ProjectsPage() {
  return <Suspense fallback={<Loader />}><ProjectsContent /></Suspense>;
}
