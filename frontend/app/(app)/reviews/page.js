"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Avatar, Badge, Loader, EmptyState, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage, getToken } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatBytes, timeAgo } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function ReviewsPage() {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState("pending");
  const { data, loading, error, reload } = useApi(`/submissions/review-queue?status=${statusFilter}`);
  const [feedback, setFeedback] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submissions = data?.submissions || [];

  const downloadFile = async (submissionId, file) => {
    try {
      const res = await fetch(`${API_BASE}/submissions/${submissionId}/files/${file._id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleReview = async (subId, action) => {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`/submissions/${subId}/review`, {
        action,
        reviewMessage: feedback[subId] || "",
      });
      showToast(
        action === "approve" ? "Submission approved successfully!" : "Changes requested successfully.",
        "success",
        action === "approve" ? "Approved" : "Feedback Sent"
      );
      setMsg({
        type: "success",
        text: action === "approve" ? "Submission approved and task marked Completed!" : "Changes requested. Developer has been notified.",
      });
      reload();
    } catch (err) {
      setMsg({ type: "error", text: errorMessage(err) });
      showToast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Review Submissions</h1>
          <p>Approve completed work or request revisions from team developers.</p>
        </div>
      </div>

      <div className="tabs">
        <button className={statusFilter === "pending" ? "on" : ""} onClick={() => setStatusFilter("pending")}>Pending Review</button>
        <button className={statusFilter === "all" ? "on" : ""} onClick={() => setStatusFilter("all")}>All History</button>
      </div>

      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

      {loading && !data ? <Loader /> : error ? (
        <PageLoaderError error={error} onRetry={reload} />
      ) : submissions.length === 0 ? (
        <div className="card">
          <EmptyState icon="checkCircle" title="No submissions waiting" text="When a developer submits completed work for a task, it will appear here." />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {submissions.map((sub) => (
            <div key={sub._id} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <Avatar user={sub.submittedBy} size={38} />
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontWeight: 600 }}>
                    <Link href={`/tasks/${sub.task?._id}`} style={{ color: "var(--neon)" }}>{sub.task?.title}</Link>{" "}
                    <span className="badge gray">v{sub.version}</span>
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Submitted by <b>{sub.submittedBy?.name}</b> • {sub.task?.project?.name} {sub.team?.name ? `• ${sub.team.name}` : ""} • {timeAgo(sub.submittedAt)}
                  </div>
                </div>
                <Badge value={sub.reviewStatus} />
              </div>

              {sub.message && <p className="pre" style={{ fontSize: 13.5, background: "var(--surface-2)", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}>{sub.message}</p>}

              {sub.files?.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {sub.files.map((f) => (
                    <button key={f._id} className="btn btn-outline btn-sm" onClick={() => downloadFile(sub._id, f)}>
                      <Icon name="download" size={14} /> {f.originalName} ({formatBytes(f.size)})
                    </button>
                  ))}
                </div>
              )}

              {sub.reviewStatus === "pending" ? (
                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 72 }}
                    placeholder="Optional note when approving, or required feedback when requesting changes..."
                    value={feedback[sub._id] || ""}
                    onChange={(e) => setFeedback({ ...feedback, [sub._id]: e.target.value })}
                  />
                  <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                    <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => handleReview(sub._id, "request_changes")}>
                      Request Changes
                    </button>
                    <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => handleReview(sub._id, "approve")}>
                      <Icon name="check" size={14} /> Approve Submission
                    </button>
                  </div>
                </div>
              ) : (
                sub.reviewMessage && (
                  <div className="muted" style={{ fontSize: 12.5, borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                    <b>Review feedback ({sub.reviewedBy?.name || "Senior"}):</b> {sub.reviewMessage}
                  </div>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
