"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Loader, EmptyState, PageLoaderError, ConfirmDialog } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

const TYPE_ICON = {
  project: "folder",
  task: "check",
  bug: "bug",
  deadline: "clock",
  project_complete_prompt: "checkCircle",
};

const TYPE_TONE = {
  project: "purple",
  task: "blue",
  bug: "red",
  deadline: "amber",
  project_complete_prompt: "green",
};

const TYPE_LABEL = {
  project: "Project",
  task: "Task",
  bug: "Bug",
  deadline: "Deadline",
  project_complete_prompt: "Completion",
};

export default function NotificationsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [actionError, setActionError] = useState("");

  const url = `/users/me/notifications?limit=100${filter === "unread" ? "&filter=unread" : ""}`;
  const { data, loading, error, reload } = useApi(url);
  const items = data?.items || [];
  const unread = data?.unread || 0;

  const markAllRead = async () => {
    setBusy(true);
    setActionError("");
    try {
      await api.patch("/users/me/notifications/read");
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleRead = async (n) => {
    try {
      await api.patch(`/users/me/notifications/${n._id}/read`, { read: !n.read });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const dismiss = async (id) => {
    try {
      await api.delete(`/users/me/notifications/${id}`);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const clearAll = async () => {
    setBusy(true);
    try {
      await api.delete("/users/me/notifications");
      setConfirmClear(false);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const markProjectCompleted = async (n) => {
    setBusy(true);
    setActionError("");
    try {
      await api.put(`/projects/${n.project}`, { status: "Completed" });
      await api.patch(`/users/me/notifications/${n._id}/dismiss-popup`);
      await api.patch(`/users/me/notifications/${n._id}/read`, { read: true });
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
          <h1>Notifications</h1>
          <p>In-app updates for your projects, tasks, bugs, and upcoming deadlines.</p>
        </div>
        <div className="actions">
          {unread > 0 && (
            <button className="btn btn-outline" onClick={markAllRead} disabled={busy}>
              <Icon name="check" size={15} />Mark all read ({unread})
            </button>
          )}
          {items.length > 0 && (
            <button className="btn btn-danger" onClick={() => setConfirmClear(true)} disabled={busy}>
              <Icon name="trash" size={15} />Clear all
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All</button>
          <button className={filter === "unread" ? "on" : ""} onClick={() => setFilter("unread")}>Unread ({unread})</button>
        </div>
        <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>
          <Link href="/settings" style={{ color: "var(--accent-light)" }}>Notification preferences →</Link>
        </span>
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      <div className="card" style={{ padding: items.length ? "6px 18px" : 18 }}>
        {loading && !data ? <Loader /> : error ? <PageLoaderError error={error} onRetry={reload} /> : items.length === 0 ? (
          <EmptyState
            icon="bell"
            title={filter === "unread" ? "You're all caught up" : "No notifications yet"}
            text="New project updates, task completions, and 7/5/3/1-day deadline reminders will appear here."
          />
        ) : (
          items.map((n) => (
            <div key={n._id} className="list-row" style={{ alignItems: "flex-start", gap: 14, padding: "14px 4px", opacity: n.read ? 0.82 : 1 }}>
              <span className={`kpi-icon ${TYPE_TONE[n.type] || "green"}`} style={{ width: 42, height: 42, borderRadius: 11, flexShrink: 0 }}>
                <Icon name={TYPE_ICON[n.type] || "bell"} size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: n.read ? 500 : 700, cursor: "pointer" }} onClick={() => router.push(n.link || "/dashboard")}>
                    {n.title}
                  </span>
                  <span className={`badge ${n.read ? "gray" : "green"}`} style={{ fontSize: 10.5 }}>
                    {TYPE_LABEL[n.type] || "Update"}
                  </span>
                  {!n.read && <span className="badge blue" style={{ fontSize: 10 }}>Unread</span>}
                </div>
                <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{n.message}</p>
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}>
                  <span className="muted" style={{ fontSize: 11.5 }}>{timeAgo(n.createdAt)}</span>
                  {n.link && (
                    <Link href={n.link} className="link" style={{ fontSize: 12 }}>Open →</Link>
                  )}
                  {n.type === "project_complete_prompt" && n.project && (
                    <button className="btn btn-primary btn-sm" onClick={() => markProjectCompleted(n)} disabled={busy}>
                      Mark as Completed
                    </button>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => toggleRead(n)} title={n.read ? "Mark unread" : "Mark read"}>
                  {n.read ? "Unread" : "Read"}
                </button>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => dismiss(n._id)} aria-label="Dismiss notification">
                  <Icon name="x" size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all notifications?"
        text="This will dismiss all notifications from your notification center."
        confirmLabel="Clear all"
        busy={busy}
        onConfirm={clearAll}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
