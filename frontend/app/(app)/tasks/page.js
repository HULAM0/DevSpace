"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Badge, Loader, EmptyState, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { TASK_STATUSES, TASK_PRIORITIES, formatDate, isOverdue } from "@/lib/utils";

const COL_COLOR = {
  Planning: "#b79cff",
  "To Do": "#8e9c90",
  "In Progress": "#6aa5ff",
  "Under Review": "#f0b84b",
  Completed: "#39e875",
};

export default function TasksPage() {
  const router = useRouter();
  const [view, setView] = useState("board");
  const [search, setSearch] = useState("");
  const [project, setProject] = useState("All");
  const [priority, setPriority] = useState("All");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("dueDate");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(null);
  const [actionError, setActionError] = useState("");

  const query = new URLSearchParams({ search, project, priority, sort, status: view === "list" ? status : "All" }).toString();
  const { data, loading, error, reload, setData } = useApi(`/tasks?${query}`);
  const { data: projData } = useApi("/projects?scope=all");
  const { data: mapData } = useApi("/teams/members-map");
  const tasks = data?.tasks || [];
  const projects = projData?.projects || [];
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};

  const assignTask = async (task, userId) => {
    setActionError("");
    const tid = task.team?._id || task.team || (allTeams.length === 1 ? allTeams[0]._id : "");
    try {
      await api.put(`/tasks/${task._id}`, { team: tid || undefined, assignedTo: userId });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  // Change status instantly in the UI, then save to the backend
  const changeStatus = async (task, newStatus) => {
    if (task.status === newStatus) return;
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)) }));
    try {
      const res = await api.patch(`/tasks/${task._id}/status`, { status: newStatus });
      if (res.data?.completionPrompt) {
        window.dispatchEvent(new CustomEvent("devspace:completion-prompt", { detail: res.data.completionPrompt }));
      }
    } catch (err) {
      setActionError(errorMessage(err));
      reload();
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await api.delete(`/tasks/${toDelete._id}`);
      setToDelete(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const TaskActions = ({ t }) => (
    <div style={{ display: "flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
      <Link href={`/tasks/${t._id}/edit`} className="btn btn-ghost btn-icon btn-sm" aria-label="Edit task"><Icon name="edit" size={14} /></Link>
      <button className="btn btn-ghost btn-icon btn-sm" style={{ color: "#ef6b6b" }} onClick={() => setToDelete(t)} aria-label="Delete task"><Icon name="trash" size={14} /></button>
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p>Unassigned tasks ready to be assigned. Once assigned, tasks move to My Assigned Tasks.</p>
        </div>
        <div className="actions">
          <Link href="/tasks/new" className="btn btn-primary"><Icon name="plus" size={16} />Add New Task</Link>
        </div>
      </div>

      <div className="toolbar">
        <div className="input-icon">
          <Icon name="search" size={16} />
          <input className="input" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="All">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="All">All Priorities</option>
          {TASK_PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        {view === "list" && (
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All Status</option>
            {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        )}
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="dueDate">Sort: Due Date</option>
          <option value="newest">Sort: Newest</option>
        </select>
        <div className="tabs" style={{ marginLeft: "auto" }}>
          <button className={view === "board" ? "on" : ""} onClick={() => setView("board")}>Board</button>
          <button className={view === "list" ? "on" : ""} onClick={() => setView("list")}>List</button>
        </div>
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      {loading && !data ? <Loader /> : error ? <PageLoaderError error={error} onRetry={reload} /> : view === "board" ? (
        <div className="kanban">
          {TASK_STATUSES.map((col) => {
            const items = tasks.filter((t) => t.status === col || (col === "Under Review" && t.status === "Review"));
            return (
              <div
                key={col}
                className={`kanban-col ${dragOver === col ? "drag-over" : ""}`}
                style={{ borderTop: `3px solid ${COL_COLOR[col]}` }}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(null);
                  const task = tasks.find((t) => t._id === e.dataTransfer.getData("text/plain"));
                  if (task) changeStatus(task, col);
                }}
              >
                <div className="col-head">
                  <span className="col-dot" style={{ background: COL_COLOR[col] }} />{col}
                  <span className="badge gray">{items.length}</span>
                  <Link href={`/tasks/new?status=${encodeURIComponent(col)}`} className="muted" style={{ marginLeft: "auto" }} aria-label={`Add task to ${col}`}><Icon name="plus" size={17} /></Link>
                </div>
                {items.length === 0 && <div className="muted" style={{ fontSize: 13, textAlign: "center", padding: "18px 0" }}>No tasks here</div>}
                {items.map((t) => (
                  <div
                    key={t._id}
                    className={`task-card ${t.status === "Completed" ? "done" : ""}`}
                    style={{ borderLeft: `3px solid ${COL_COLOR[col]}` }}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", t._id)}
                    onClick={() => router.push(`/tasks/${t._id}`)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Badge value={t.priority} />
                      <span style={{ marginLeft: "auto" }}><TaskActions t={t} /></span>
                    </div>
                    <div className="t-title">{t.title}</div>
                    <div className="t-meta">
                      <span style={{ display: "flex", gap: 5, alignItems: "center", minWidth: 0 }}><Icon name="folder" size={13} />{t.project?.name}</span>
                      <span style={{ marginLeft: "auto", display: "flex", gap: 5, alignItems: "center", color: t.status !== "Completed" && isOverdue(t.dueDate) ? "#ef6b6b" : undefined }}>
                        <Icon name="cal" size={13} />{formatDate(t.dueDate)}
                      </span>
                    </div>
                    {t.assignedTo?.name && (
                      <div style={{ fontSize: 11.5, color: "var(--muted)", display: "flex", alignItems: "center", gap: 5 }}>
                        <Icon name="user" size={12} /> {t.assignedTo.name}
                      </div>
                    )}
                    {t.canManage && (() => {
                      const tid = t.team?._id || t.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                      const list = tid ? (membersByTeam[String(tid)] || []) : [];
                      return list.length > 0 ? (
                        <select
                          className="select"
                          style={{ height: 30, fontSize: 11.5 }}
                          value={t.assignedTo?._id || ""}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => assignTask(t, e.target.value)}
                          aria-label="Assign task"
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
                    <select className="select" style={{ height: 32, fontSize: 12 }} value={t.status}
                      onClick={(e) => e.stopPropagation()} onChange={(e) => changeStatus(t, e.target.value)} aria-label="Change status">
                      {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                ))}
                <Link href={`/tasks/new?status=${encodeURIComponent(col)}`} className="add-dashed">+ Add Task</Link>
              </div>
            );
          })}
        </div>
      ) : tasks.length === 0 ? (
        <div className="card"><EmptyState icon="check" title="No tasks found" text="Try changing the filters or add a new task." /></div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Task</th><th>Project</th><th>Assign To</th><th>Priority</th><th>Status</th><th>Due Date</th><th>Created</th><th></th></tr></thead>
              <tbody>
                {tasks.map((t) => {
                  const tid = t.team?._id || t.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                  const list = tid ? (membersByTeam[String(tid)] || []) : [];
                  return (
                  <tr key={t._id} className="clickable" onClick={() => router.push(`/tasks/${t._id}`)}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.title}</div>
                      <div className="muted" style={{ fontSize: 12, maxWidth: 320, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.description}</div>
                    </td>
                    <td className="muted">{t.project?.name}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {t.canManage && list.length > 0 ? (
                        <select className="select" style={{ height: 32, fontSize: 12, width: 150 }} value={t.assignedTo?._id || ""} onChange={(e) => assignTask(t, e.target.value)}>
                          <option value="">Unassigned</option>
                          {list.map((m) => (
                            <option key={m._id} value={m._id}>
                              {m.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                            </option>
                          ))}
                        </select>
                      ) : <span className="muted">Unassigned</span>}
                    </td>
                    <td><Badge value={t.priority} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select className="select" style={{ height: 32, fontSize: 12, width: 130 }} value={t.status} onChange={(e) => changeStatus(t, e.target.value)}>
                        {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="muted">{formatDate(t.dueDate)}</td>
                    <td className="muted">{formatDate(t.createdAt)}</td>
                    <td><TaskActions t={t} /></td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(toDelete)} title="Delete task?" text={`“${toDelete?.title}” will be permanently deleted.`}
        busy={busy} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </>
  );
}
