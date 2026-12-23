"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Badge, Loader, EmptyState, ConfirmDialog, PageLoaderError } from "@/components/ui";
import { StatCard } from "@/components/charts";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { BUG_SEVERITIES, BUG_PRIORITIES, BUG_STATUSES, formatDate } from "@/lib/utils";

const BUG_ACCENT = {
  Critical: "#ef5b5b",
  High: "#ef5b5b",
  Medium: "#f0b84b",
  Low: "#39e875",
};

export default function BugsPage() {
  const router = useRouter();
  const [view, setView] = useState("cards");
  const [search, setSearch] = useState("");
  const [project, setProject] = useState("All");
  const [severity, setSeverity] = useState("All");
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const query = new URLSearchParams({ search, project, severity, priority, status }).toString();
  const { data, loading, error, reload } = useApi(`/bugs?${query}`);
  const { data: projData } = useApi("/projects?scope=all");
  const { data: mapData } = useApi("/teams/members-map");
  const bugs = data?.bugs || [];
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};
  const summary = data?.summary || { open: 0, inProgress: 0, resolved: 0, critical: 0 };

  const assignBug = async (bug, userId) => {
    setActionError("");
    const tid = bug.team?._id || bug.team || (allTeams.length === 1 ? allTeams[0]._id : "");
    try {
      await api.put(`/bugs/${bug._id}`, { team: tid || undefined, assignedTo: userId });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const changeStatus = async (bug, newStatus) => {
    try {
      await api.patch(`/bugs/${bug._id}/status`, { status: newStatus });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.delete(`/bugs/${toDelete._id}`);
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
          <h1>Bugs</h1>
          <p>Unassigned bug reports. Once assigned, bugs move to My Assigned Bugs.</p>
        </div>
        <div className="actions">
          <Link href="/bugs/new" className="btn btn-primary"><Icon name="plus" size={16} />Report Bug</Link>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Open Bugs" value={summary.open} icon="bug" tone="red" />
        <StatCard label="In Progress" value={summary.inProgress} icon="clock" tone="amber" />
        <StatCard label="Resolved" value={summary.resolved} icon="checkCircle" tone="green" />
        <StatCard label="Critical (unresolved)" value={summary.critical} icon="zap" tone="red" />
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      <div className="toolbar">
        <div className="input-icon">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search bugs..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="All">All Projects</option>
          {(projData?.projects || []).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="All">All Priority</option>
          {BUG_PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select className="select" value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="All">All Severity</option>
          {BUG_SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All Status</option>
          {BUG_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <div className="tabs" style={{ marginLeft: "auto" }}>
          <button className={view === "cards" ? "on" : ""} onClick={() => setView("cards")}>Cards</button>
          <button className={view === "table" ? "on" : ""} onClick={() => setView("table")}>Table</button>
        </div>
      </div>

      {loading && !data ? <Loader /> : error ? (
        <PageLoaderError error={error} onRetry={reload} />
      ) : bugs.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="bug"
            title="No bug reports found"
            text="Great news — or try changing the filters."
            action={<Link href="/bugs/new" className="btn btn-primary btn-sm"><Icon name="plus" size={14} />Report Bug</Link>}
          />
        </div>
      ) : view === "cards" ? (
        <div className="grid-3">
          {bugs.map((b) => (
            <div
              key={b._id}
              className="bug-card"
              style={{ "--bug-accent": BUG_ACCENT[b.severity] || "#f27777", cursor: "pointer" }}
              onClick={() => router.push(`/bugs/${b._id}`)}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{b.title}</div>
                <span className="icon-tile red" style={{ width: 30, height: 30 }}><Icon name="bug" size={14} /></span>
              </div>
              <p className="muted" style={{ fontSize: 13, minHeight: 38, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {b.description}
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Badge value={b.severity} />
                <Badge value={b.priority || "Medium"} />
                <Badge value={b.status} dot />
              </div>
              {b.canManage && (() => {
                const tid = b.team?._id || b.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                const list = tid ? (membersByTeam[String(tid)] || []) : [];
                return list.length > 0 ? (
                  <select
                    className="select"
                    style={{ height: 30, fontSize: 11.5 }}
                    value={b.assignedTo?._id || ""}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => assignBug(b, e.target.value)}
                    aria-label="Assign bug"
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
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: 10, fontSize: 12 }} className="muted">
                <span>{b.project?.name} • {b.assignedTo?.name ? `Assigned: ${b.assignedTo.name}` : "Unassigned"} • {formatDate(b.createdAt)}</span>
                <div style={{ display: "flex", gap: 4 }} onClick={(e) => e.stopPropagation()}>
                  <Link href={`/bugs/${b._id}/edit`} className="btn btn-ghost btn-icon btn-sm" aria-label="Edit bug"><Icon name="edit" size={14} /></Link>
                  <button className="btn btn-ghost btn-icon btn-sm" style={{ color: "#ef6b6b" }} onClick={() => setToDelete(b)} aria-label="Delete bug"><Icon name="trash" size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Bug</th><th>Project</th><th>Assigned To</th><th>Severity</th><th>Priority</th><th>Status</th><th>Reported</th><th>Actions</th></tr></thead>
              <tbody>
                {bugs.map((b) => (
                  <tr key={b._id} className="clickable" onClick={() => router.push(`/bugs/${b._id}`)}>
                    <td>
                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <span className="icon-tile red"><Icon name="bug" size={16} /></span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600 }}>{b.title}</div>
                          <div className="muted" style={{ fontSize: 12, maxWidth: 300, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="muted">{b.project?.name}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {b.canManage ? (() => {
                        const tid = b.team?._id || b.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                        const list = tid ? (membersByTeam[String(tid)] || []) : [];
                        return list.length > 0 ? (
                          <select className="select" style={{ height: 32, fontSize: 12, width: 150 }} value={b.assignedTo?._id || ""} onChange={(e) => assignBug(b, e.target.value)}>
                            <option value="">Unassigned</option>
                            {list.map((m) => (
                              <option key={m._id} value={m._id}>
                                {m.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                              </option>
                            ))}
                          </select>
                        ) : <span className="muted">Unassigned</span>;
                      })() : <span className="muted">{b.assignedTo?.name || "Unassigned"}</span>}
                    </td>
                    <td><Badge value={b.severity} /></td>
                    <td><Badge value={b.priority || "Medium"} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select className="select" style={{ height: 32, fontSize: 12, width: 130 }} value={b.status} onChange={(e) => changeStatus(b, e.target.value)} aria-label="Update status">
                        {BUG_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="muted">{formatDate(b.createdAt)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Link href={`/bugs/${b._id}`} className="btn btn-ghost btn-icon btn-sm" aria-label="View bug"><Icon name="eye" size={14} /></Link>
                        <Link href={`/bugs/${b._id}/edit`} className="btn btn-ghost btn-icon btn-sm" aria-label="Edit bug"><Icon name="edit" size={14} /></Link>
                        <button className="btn btn-ghost btn-icon btn-sm" style={{ color: "#ef6b6b" }} onClick={() => setToDelete(b)} aria-label="Delete bug"><Icon name="trash" size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(toDelete)} title="Delete bug report?" text={`“${toDelete?.title}” will be permanently deleted.`}
        busy={busy} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </>
  );
}
