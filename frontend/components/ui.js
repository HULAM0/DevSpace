"use client";
import Icon from "./Icon";
import { badgeColor, initials } from "@/lib/utils";

export function Badge({ value, color, dot }) {
  return (
    <span className={`badge ${color || badgeColor(value)}`}>
      {dot && <span style={{ fontSize: 8 }}>●</span>}
      {value}
    </span>
  );
}

export function Avatar({ user, size = 36 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {user?.avatar ? <img src={user.avatar} alt={user.name} /> : initials(user?.name)}
    </span>
  );
}

export function Loader() {
  return (
    <div className="loading-box">
      <div className="spinner" />
    </div>
  );
}

export function EmptyState({ icon = "folder", title, text, action }) {
  return (
    <div className="empty">
      <span className="icon-tile"><Icon name={icon} size={24} /></span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Progress({ value }) {
  return (
    <div className="progress">
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

// "Are you sure?" popup used before deleting anything
export function ConfirmDialog({ open, title, text, confirmLabel = "Delete", busy, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="form-actions">
          <button className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            <Icon name="trash" size={15} /> {busy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// Faint checker squares used in the hero and stat cards (fixed pattern, no randomness)
const PATTERN = [0, 0.05, 0, 0.07, 0.03, 0, 0.045, 0, 0.06, 0, 0.025, 0.05, 0, 0.07, 0, 0.03];
export function Checker({ cols = 4, rows = 3, size = 22, offset = 0, fade = "left" }) {
  const mask = fade === "left" ? "linear-gradient(90deg,transparent,#000 80%)" : "linear-gradient(90deg,#000 20%,transparent)";
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, WebkitMaskImage: mask, maskImage: mask }}>
      {Array.from({ length: cols * rows }, (_, i) => (
        <i key={i} style={{ width: size, height: size, background: `rgba(255,255,255,${PATTERN[(i + offset) % PATTERN.length]})` }} />
      ))}
    </div>
  );
}

export function PageLoaderError({ error, onRetry }) {
  return (
    <div className="card">
      <div className="alert error">{error}</div>
      {onRetry && <button className="btn btn-outline btn-sm" style={{ marginTop: 12 }} onClick={onRetry}>Try again</button>}
    </div>
  );
}
