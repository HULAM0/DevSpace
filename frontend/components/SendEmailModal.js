"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";

// Optional manual email composer.
// Never sends emails automatically and never uses SMTP, Nodemailer, or Gmail OAuth.
// Includes the team's shareable invite link so anyone can click it to join.
export default function SendEmailModal({ open, onClose, members = [], inviteLink = "", defaultSubject = "", defaultMessage = "" }) {
  const [selected, setSelected] = useState([]);
  const [extraEmails, setExtraEmails] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (open) {
      setSelected(members.map((m) => m.user?.email || m.email).filter(Boolean));
      setSubject(defaultSubject);
      setMessage(
        defaultMessage ||
          (inviteLink
            ? `You are invited to join our DevSpace team!\n\nClick this link to join:\n${inviteLink}\n`
            : "")
      );
      setNotice("");
      setCopied(false);
    }
  }, [open, members, inviteLink, defaultSubject, defaultMessage]);

  if (!open) return null;

  const emails = members
    .map((m) => ({
      name: m.user?.name || m.name,
      email: m.user?.email || m.email,
    }))
    .filter((m) => m.email);

  const allRecipients = [
    ...selected,
    ...extraEmails
      .split(",")
      .map((e) => e.trim())
      .filter((e) => /^\S+@\S+\.\S+$/.test(e)),
  ];
  const uniqueRecipients = Array.from(new Set(allRecipients));

  const toggle = (email) => {
    setSelected((prev) => (prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]));
  };

  const copyLink = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const validate = () => {
    if (!uniqueRecipients.length) {
      setNotice("Please select or enter at least one email address.");
      return false;
    }
    if (!subject.trim()) {
      setNotice("Please enter an email subject.");
      return false;
    }
    return true;
  };

  const openGmail = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(uniqueRecipients.join(","))}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setNotice("Opened Gmail compose in a new tab. Review your message and send manually.");
  };

  const openMailApp = () => {
    if (!validate()) return;
    const mailto = `mailto:${encodeURIComponent(uniqueRecipients.join(","))}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = mailto;
    setNotice("Opening your default email app.");
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()} onSubmit={openGmail}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon name="mail" size={18} style={{ color: "var(--neon)" }} /> Invite &amp; Send Email
          </h3>
          <button type="button" className="btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>

        {notice && <div className="alert success" style={{ marginBottom: 12, fontSize: 12.5 }}>{notice}</div>}

        {inviteLink && (
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Shareable Team Invite Link (any account can join)</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input" readOnly value={inviteLink} style={{ height: 38, fontSize: 12.5 }} />
              <button type="button" className="btn btn-outline btn-sm" style={{ height: 38 }} onClick={copyLink}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        )}

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Additional Gmail / Email Addresses (comma-separated)</label>
          <input
            className="input"
            style={{ height: 40, fontSize: 13 }}
            placeholder="friend1@gmail.com, friend2@gmail.com"
            value={extraEmails}
            onChange={(e) => setExtraEmails(e.target.value)}
          />
        </div>

        {emails.length > 0 && (
          <div className="field" style={{ marginBottom: 12 }}>
            <label>Or select team members ({selected.length})</label>
            <div style={{ maxHeight: 110, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 10, padding: 8, background: "var(--surface-2)" }}>
              {emails.map((item) => (
                <label key={item.email} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px", cursor: "pointer", fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={selected.includes(item.email)}
                    onChange={() => toggle(item.email)}
                    style={{ accentColor: "#39e875" }}
                  />
                  <span style={{ fontWeight: 500 }}>{item.name}</span>
                  <span className="muted" style={{ fontSize: 12, marginLeft: "auto" }}>{item.email}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="field" style={{ marginBottom: 12 }}>
          <label>Subject</label>
          <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Join our team on DevSpace" />
        </div>

        <div className="field">
          <label>Message</label>
          <textarea className="textarea" style={{ minHeight: 92 }} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your message..." />
        </div>

        <div className="form-actions" style={{ marginTop: 18, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-outline" onClick={openMailApp}>Mail App</button>
          <button className="btn btn-primary"><Icon name="mail" size={15} /> Open in Gmail</button>
        </div>
      </form>
    </div>
  );
}
