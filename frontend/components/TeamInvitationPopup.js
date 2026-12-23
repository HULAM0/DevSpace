"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { Badge } from "./ui";
import api, { errorMessage } from "@/lib/api";
import { useToast } from "@/context/ToastContext";

const DURATION_MS = 5000;

// Centered Dark Emerald popup for a pending team invitation.
// - "Join Team": accepts the invitation and adds the user with the assigned role.
// - "Dismiss" (or auto-dismiss after 5s): hides the popup only; keeps it pending in the bell & /teams.
export default function TeamInvitationPopup({ invitation, onDismiss, onJoined }) {
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!invitation) return;
    setClosing(false);
    const timer = setTimeout(() => {
      setClosing(true);
      setTimeout(() => onDismiss?.(invitation._id), 280);
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, [invitation, onDismiss]);

  if (!invitation) return null;

  const handleDismiss = () => {
    setClosing(true);
    setTimeout(() => onDismiss?.(invitation._id), 260);
  };

  const handleJoin = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/invitations/${invitation._id}/respond`, { action: "accept" });
      showToast(res.data.message, "success", "Team Joined");
      onJoined?.(res.data.teamId);
    } catch (err) {
      showToast(errorMessage(err), "error", "Invitation Error");
      onDismiss?.(invitation._id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-popup-wrap" role="dialog" aria-live="polite" aria-label="Team Invitation">
      <div className={`toast-card ${closing ? "closing" : ""}`} style={{ pointerEvents: "auto" }}>
        <div className="toast-body" style={{ alignItems: "flex-start", gap: 14, padding: "16px 16px 12px" }}>
          <span className="kpi-icon green" style={{ width: 42, height: 42, borderRadius: 12 }}>
            <Icon name="users" size={20} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Team Invitation</div>
            <p className="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 1.45 }}>
              <b style={{ color: "var(--text)" }}>{invitation.invitedBy?.name || "A team member"}</b> wants you to join{" "}
              <b style={{ color: "var(--neon)" }}>{invitation.team?.name}</b>.
            </p>
            <div style={{ marginTop: 8 }}>
              <Badge
                value={invitation.assignedTeamRole === "senior" ? "Senior Developer" : "Junior Developer"}
                color={invitation.assignedTeamRole === "senior" ? "amber" : "blue"}
              />
            </div>
          </div>
          <button type="button" className="btn-ghost btn-icon btn-sm" onClick={handleDismiss} aria-label="Dismiss popup" disabled={busy}>
            <Icon name="x" size={15} />
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "0 16px 14px" }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleDismiss} disabled={busy}>
            Dismiss
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleJoin} disabled={busy}>
            <Icon name="check" size={14} /> {busy ? "Joining..." : "Join Team"}
          </button>
        </div>

        <div className="toast-progress">
          <span style={{ animationDuration: `${DURATION_MS}ms` }} />
        </div>
      </div>
    </div>
  );
}
