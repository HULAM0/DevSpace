"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Avatar, Badge, Loader, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage, getToken } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { TASK_STATUSES, formatDate, formatBytes, isOverdue, readFilesAsPayload, timeAgo } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function TaskDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const fileRef = useRef(null);
  const { data, loading, error, reload, setData } = useApi(`/tasks/${id}`);
  const { data: commentsData, reload: reloadComments } = useApi(`/tasks/${id}/comments`);
  const { data: subsData, reload: reloadSubs } = useApi(`/tasks/${id}/submissions`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [subMessage, setSubMessage] = useState("");
  const [subFiles, setSubFiles] = useState([]);

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;
  const t = data.task;
  const canManage = Boolean(data.canManage);
  const comments = commentsData?.comments || [];
  const submissions = subsData?.submissions || [];

  const changeStatus = async (status) => {
    try {
      const res = await api.patch(`/tasks/${id}/status`, { status });
      setData({ task: { ...res.data.task, project: t.project, team: t.team, assignedTo: t.assignedTo, assignedBy: t.assignedBy } });
      if (res.data?.completionPrompt) {
        window.dispatchEvent(new CustomEvent("devspace:completion-prompt", { detail: res.data.completionPrompt }));
      }
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/tasks/${id}`);
      router.push("/tasks");
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
      setBusy(false);
      setConfirm(false);
    }
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setBusy(true);
    try {
      await api.post(`/tasks/${id}/comments`, {
        message: commentText,
        parentComment: replyTo?._id || null,
      });
      setCommentText("");
      setReplyTo(null);
      reloadComments();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const submitWork = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionMsg(null);
    try {
      const filesPayload = subFiles.length ? await readFilesAsPayload(subFiles) : [];
      const res = await api.post(`/tasks/${id}/submissions`, {
        message: subMessage,
        files: filesPayload,
      });
      setSubMessage("");
      setSubFiles([]);
      if (fileRef.current) fileRef.current.value = "";
      setActionMsg({ type: "success", text: `Submission v${res.data.submission.version} uploaded! Task moved to Review.` });
      showToast(`Submission v${res.data.submission.version} uploaded successfully!`, "success");
      reload();
      reloadSubs();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const downloadFile = async (submissionId, file) => {
    const res = await fetch(`${API_BASE}/submissions/${submissionId}/files/${file._id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) return setActionMsg({ type: "error", text: "Download failed" });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.originalName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const overdue = t.status !== "Completed" && isOverdue(t.dueDate);

  return (
    <>
      <Link href={t.assignedTo ? "/my-tasks" : "/tasks"} className="back-link"><Icon name="back" size={15} />Back to {t.assignedTo ? "My Assigned Tasks" : "Tasks"}</Link>
      <div className="page-head">
        <span className="kpi-icon green" style={{ width: 50, height: 50, borderRadius: 13 }}><Icon name="check" size={22} /></span>
        <div>
          <h1>{t.title}</h1>
          <p>
            In <Link href={`/projects/${t.project?._id}`} style={{ color: "var(--neon)" }}>{t.project?.name}</Link>
            {t.team?.name ? ` • ${t.team.name}` : ""}
          </p>
        </div>
        <div className="actions">
          {canManage && (
            <>
              <Link href={`/tasks/${id}/edit`} className="btn btn-primary"><Icon name="edit" size={15} />Edit Task</Link>
              <button className="btn btn-danger" onClick={() => setConfirm(true)}><Icon name="trash" size={15} />Delete Task</button>
            </>
          )}
        </div>
      </div>

      {actionMsg && <div className={`alert ${actionMsg.type}`}>{actionMsg.text}</div>}

      <div className="detail-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Task Description</h3></div>
            <p className="pre">{t.description || "No description added."}</p>
            <div style={{ marginTop: 20 }}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Change Status</div>
              <div className="tabs" style={{ flexWrap: "wrap" }}>
                {TASK_STATUSES.map((s) => (
                  <button key={s} className={t.status === s ? "on" : ""} onClick={() => changeStatus(s)}>{s}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Submit Completed Work */}
          <div className="card">
            <div className="card-head"><h3>Submit Completed Work</h3></div>
            <form onSubmit={submitWork} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <textarea
                className="textarea"
                style={{ minHeight: 74 }}
                placeholder="Write a short message about what you completed..."
                value={subMessage}
                onChange={(e) => setSubMessage(e.target.value)}
              />
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input ref={fileRef} type="file" multiple className="input" style={{ paddingTop: 9, flex: 1 }} onChange={(e) => setSubFiles(Array.from(e.target.files || []))} />
                <button className="btn btn-primary" disabled={busy}>
                  <Icon name="upload" size={15} /> Submit for Review
                </button>
              </div>
            </form>

            {submissions.length > 0 && (
              <div style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>Submission History ({submissions.length})</div>
                {submissions.map((sub) => (
                  <div key={sub._id} style={{ padding: 12, borderRadius: 10, background: "var(--surface-2)", border: "1px solid var(--border)", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <b>Version {sub.version}</b>
                      <Badge value={sub.reviewStatus} />
                      <span className="muted" style={{ fontSize: 11.5, marginLeft: "auto" }}>{sub.submittedBy?.name} • {timeAgo(sub.submittedAt)}</span>
                    </div>
                    {sub.message && <p className="pre" style={{ fontSize: 13, marginTop: 6 }}>{sub.message}</p>}
                    {sub.files?.length > 0 && (
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                        {sub.files.map((f) => (
                          <button key={f._id} type="button" className="btn btn-outline btn-sm" onClick={() => downloadFile(sub._id, f)}>
                            <Icon name="download" size={13} /> {f.originalName} ({formatBytes(f.size)})
                          </button>
                        ))}
                      </div>
                    )}
                    {sub.reviewMessage && (
                      <div style={{ marginTop: 8, fontSize: 12.5, color: sub.reviewStatus === "approved" ? "var(--neon)" : "#f27777" }}>
                        <b>Review Feedback ({sub.reviewedBy?.name || "Senior"}):</b> {sub.reviewMessage}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Task Comments & Discussion */}
          <div className="card">
            <div className="card-head"><h3>Comments &amp; Discussion ({comments.length})</h3></div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
              {comments.length === 0 && <p className="muted">No comments yet. Ask a question or post an update below.</p>}
              {comments.map((c) => (
                <div key={c._id} style={{ display: "flex", gap: 10, paddingLeft: c.parentComment ? 28 : 0 }}>
                  <Avatar user={c.author} size={32} />
                  <div style={{ flex: 1, background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "9px 12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <b style={{ fontSize: 13 }}>{c.author?.name}</b>
                      <span className="muted" style={{ fontSize: 11 }}>{timeAgo(c.createdAt)}</span>
                      <button type="button" className="btn-ghost btn-sm" style={{ marginLeft: "auto", fontSize: 11, height: 22, padding: "0 8px" }} onClick={() => setReplyTo(c)}>
                        Reply
                      </button>
                    </div>
                    <p className="pre" style={{ fontSize: 13, marginTop: 4 }}>{c.message}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={postComment} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {replyTo && (
                <div style={{ fontSize: 12, color: "var(--neon)", display: "flex", alignItems: "center", gap: 8 }}>
                  Replying to {replyTo.author?.name}
                  <button type="button" className="btn-ghost btn-sm" style={{ height: 22 }} onClick={() => setReplyTo(null)}>Cancel</button>
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <input className="input" placeholder="Write a comment or question..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
                <button className="btn btn-primary" disabled={busy}>Post</button>
              </div>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Details</h3></div>
          <div className="info-list">
            <div className="row"><span>Related Project</span><span>{t.project?.name}</span></div>
            {t.assignedTo && <div className="row"><span>Assigned To</span><span>{t.assignedTo.name}</span></div>}
            {t.assignedBy && <div className="row"><span>Assigned By</span><span>{t.assignedBy.name}</span></div>}
            <div className="row"><span>Priority</span><Badge value={t.priority} /></div>
            <div className="row"><span>Current Status</span><Badge value={t.status} /></div>
            <div className="row"><span>Due Date</span><span style={{ color: overdue ? "#ef6b6b" : undefined }}>{formatDate(t.dueDate, true)}{overdue && " (overdue)"}</span></div>
            <div className="row"><span>Created Date</span><span>{formatDate(t.createdAt, true)}</span></div>
            {t.completedAt && <div className="row"><span>Completed</span><span>{formatDate(t.completedAt, true)}</span></div>}
          </div>
        </div>
      </div>

      <ConfirmDialog open={confirm} title="Delete task?" text={`“${t.title}” will be permanently deleted.`}
        busy={busy} onConfirm={remove} onCancel={() => setConfirm(false)} />
    </>
  );
}
