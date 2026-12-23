"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Badge, Loader, EmptyState, ConfirmDialog, PageLoaderError } from "@/components/ui";
import { StatCard } from "@/components/charts";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { formatDate, isOverdue } from "@/lib/utils";

export default function MyAssignedTasksPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useApi("/tasks/assigned");
  const { data: mapData } = useApi("/teams/members-map");
  const [filter, setFilter] = useState("All");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const tasks = data?.tasks || [];
  const allTeams = mapData?.teams || [];
  const membersByTeam = mapData?.membersByTeam || {};
  const isOwnerView = Boolean(data?.isOwnerView);
  const s = data?.summary || { total: 0, todo: 0, inProgress: 0, review: 0, completed: 0, overdue: 0 };

  const changeAssignee = async (task, userId) => {
    setActionError("");
    const tid = task.team?._id || task.team || (allTeams.length === 1 ? allTeams[0]._id : "");
    try {
      await api.put(`/tasks/${task._id}`, { team: tid || undefined, assignedTo: userId });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const visible = tasks.filter((t) => {
    if (filter === "All") return true;
    if (filter === "Overdue") return t.status !== "Completed" && isOverdue(t.dueDate);
    if (filter === "Under Review") return t.status === "Under Review" || t.status === "Review";
    return t.status === filter;
  });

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

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My Assigned Tasks</h1>
          <p>
            Tasks assigned to you{isOwnerView ? " and all assigned tasks in your teams" : ""}.
          </p>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Assigned" value={s.total} icon="clipboard" tone="green" />
        <StatCard label="In Progress" value={s.inProgress} icon="clock" tone="blue" />
        <StatCard label="Under Review" value={s.review} icon="eye" tone="amber" />
        <StatCard label="Overdue" value={s.overdue} icon="alert" tone="red" />
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      <div className="tabs" style={{ flexWrap: "wrap" }}>
        {["All", "Planning", "To Do", "In Progress", "Under Review", "Completed", "Overdue"].map((f) => (
          <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      <div className="card" style={{ padding: visible.length ? 0 : undefined, overflow: "hidden" }}>
        {visible.length === 0 ? (
          <EmptyState icon="clipboard" title="No assigned tasks here" text="Tasks assigned to you or your team members will appear here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Assigned To</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => {
                  const overdue = t.status !== "Completed" && isOverdue(t.dueDate);
                  return (
                    <tr key={t._id} className="clickable" onClick={() => router.push(`/tasks/${t._id}`)}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {t.team?.name ? `${t.team.name} • ` : ""}Assigned by {t.assignedBy?.name || "Owner"}
                        </div>
                      </td>
                      <td className="muted">{t.project?.name}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {t.canManage ? (() => {
                          const tid = t.team?._id || t.team || (allTeams.length === 1 ? allTeams[0]._id : "");
                          const list = tid ? (membersByTeam[String(tid)] || []) : [];
                          return list.length > 0 ? (
                            <select
                              className="select"
                              style={{ height: 32, fontSize: 12, width: 155 }}
                              value={t.assignedTo?._id || ""}
                              onChange={(e) => changeAssignee(t, e.target.value)}
                              aria-label="Change assigned member"
                            >
                              <option value="">Unassigned</option>
                              {list.map((m) => (
                                <option key={m._id} value={m._id}>
                                  {m.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                                </option>
                              ))}
                            </select>
                          ) : <span className="badge green" style={{ fontSize: 11.5 }}>{t.assignedTo?.name || "—"}</span>;
                        })() : (
                          <span className="badge green" style={{ fontSize: 11.5 }}>{t.assignedTo?.name || "—"}</span>
                        )}
                      </td>
                      <td><Badge value={t.priority} /></td>
                      <td><Badge value={t.status} /></td>
                      <td className="muted" style={{ color: overdue ? "#f27777" : undefined }}>
                        {formatDate(t.dueDate)}{overdue ? " (overdue)" : ""}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Link href={`/tasks/${t._id}`} className="btn btn-ghost btn-icon btn-sm" aria-label="View task"><Icon name="eye" size={14} /></Link>
                          {t.canManage && (
                            <>
                              <Link href={`/tasks/${t._id}/edit`} className="btn btn-ghost btn-icon btn-sm" aria-label="Edit task"><Icon name="edit" size={14} /></Link>
                              <button className="btn btn-ghost btn-icon btn-sm" style={{ color: "#ef6b6b" }} onClick={() => setToDelete(t)} aria-label="Delete task"><Icon name="trash" size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete task?"
        text={`“${toDelete?.title}” will be permanently deleted.`}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
