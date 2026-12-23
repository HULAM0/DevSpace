"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import api, { errorMessage } from "@/lib/api";
import { useToast } from "@/context/ToastContext";

const DURATION_MS = 5000;

// Centered Dark Emerald popup shown when all tasks of a project are completed.
// Auto-dismisses after 5 seconds with a shrinking progress line, keeping the notification in the bell.
export default function ProjectCompletionPopup({ prompt, onClose, onCompleted }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!prompt) return;
    setClosing(false);
    const timer = setTimeout(() => {
      setClosing(true);
      setTimeout(() => {
        api.patch(`/users/me/notifications/${prompt._id}/dismiss-popup`).catch(() => {});
        onClose?.();
      }, 280);
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, [prompt, onClose]);

  if (!prompt) return null;

  const markCompleted = async () => {
    setBusy(true);
    try {
      await api.put(`/projects/${prompt.project}`, { status: "Completed" });
      await api.patch(`/users/me/notifications/${prompt._id}/dismiss-popup`);
      showToast("Project Completed Successfully!", "success", "Completed");
      onCompleted?.(prompt);
      onClose();
    } catch (err) {
      showToast(errorMessage(err), "error");
      setBusy(false);
    }
  };

  const dismiss = async () => {
    setBusy(true);
    setClosing(true);
    try {
      await api.patch(`/users/me/notifications/${prompt._id}/dismiss-popup`);
    } catch {
      // ignore
    } finally {
      setTimeout(() => {
        setBusy(false);
        onClose();
      }, 240);
    }
  };

  return (
    <div className="center-popup-wrap" role="alertdialog" aria-live="polite" aria-label="Project completion">
      <div className={`toast-card ${closing ? "closing" : ""}`} style={{ pointerEvents: "auto" }}>
        <div className="toast-body" style={{ alignItems: "flex-start", gap: 12, padding: "16px 16px 12px" }}>
          <span className="kpi-icon green" style={{ width: 42, height: 42, borderRadius: 12, flexShrink: 0 }}>
            <Icon name="checkCircle" size={21} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>{prompt.title || "Project Completed Successfully!"}</div>
            <Link href={prompt.link || `/projects/${prompt.project}`} className="cp-msg" onClick={dismiss} style={{ fontSize: 12.5, color: "var(--muted)", display: "block", marginTop: 3 }}>
              {prompt.message}
            </Link>
          </div>
          <button className="btn-ghost btn-icon btn-sm" onClick={dismiss} aria-label="Dismiss popup" disabled={busy}>
            <Icon name="x" size={15} />
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "0 16px 14px" }}>
          <button className="btn btn-outline btn-sm" onClick={dismiss} disabled={busy}>Dismiss</button>
          <button className="btn btn-primary btn-sm" onClick={markCompleted} disabled={busy}>
            {busy ? "Updating..." : "Mark as Completed"}
          </button>
        </div>
        <div className="toast-progress">
          <span style={{ animationDuration: `${DURATION_MS}ms` }} />
        </div>
      </div>
    </div>
  );
}
