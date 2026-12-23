"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Badge, Loader, Progress, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage, getToken } from "@/lib/api";
import { formatDate, formatBytes, readFilesAsPayload } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const fileRef = useRef(null);
  const { data, loading, error, reload } = useApi(`/projects/${id}`);
  const { data: msData, reload: reloadMs } = useApi(`/projects/${id}/milestones`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [msForm, setMsForm] = useState({ title: "", targetDate: "" });

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const { project: p, tasks, bugs, isSenior } = data;
  const milestones = msData?.milestones || [];
  const pending = p.totalTasks - p.completedTasks;

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/projects/${id}`);
      router.push("/projects");
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
      setBusy(false);
      setConfirm(false);
    }
  };

  const uploadFiles = async (e) => {
    const selected = e.target.files;
    if (!selected?.length) return;
    setBusy(true);
    setActionMsg(null);
    try {
      const payload = await readFilesAsPayload(selected);
      await api.post(`/projects/${id}/attachments`, { files: payload });
      setActionMsg({ type: "success", text: `${payload.length} file(s) uploaded securely.` });
      reload();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const downloadFile = async (file) => {
    try {
      const res = await fetch(`${API_BASE}/projects/${id}/attachments/${file._id}`, {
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
      setActionMsg({ type: "error", text: err.message });
    }
  };

  const deleteFile = async (fileId) => {
    try {
      await api.delete(`/projects/${id}/attachments/${fileId}`);
      reload();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const addMilestone = async (e) => {
    e.preventDefault();
    if (!msForm.title.trim()) return;
    try {
      await api.post(`/projects/${id}/milestones`, msForm);
      setMsForm({ title: "", targetDate: "" });
      reloadMs();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    }
  };

  const toggleMilestone = async (m) => {
    const next = m.status === "Completed" ? "Pending" : "Completed";
    await api.put(`/milestones/${m._id}`, { status: next });
    reloadMs();
  };

  return (
    <>
      <Link href="/projects" className="back-link"><Icon name="back" size={15} />Back to Projects</Link>
      <div className="page-head">
        <span className="kpi-icon green" style={{ width: 50, height: 50, borderRadius: 13 }}><Icon name="code" size={22} /></span>
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {p.name} <Badge value={p.status} />
            {p.team?.name && <Link href={`/teams/${p.team._id}`} className="badge blue">{p.team.name}</Link>}
          </h1>
          <p>{p.category}</p>
        </div>
        <div className="actions">
          {isSenior && <Link href={`/tasks/new?project=${id}`} className="btn btn-outline"><Icon name="plus" size={15} />Add Task</Link>}
          <Link href={`/bugs/new?project=${id}`} className="btn btn-outline"><Icon name="bug" size={15} />Report Bug</Link>
          {isSenior && <Link href={`/projects/${id}/edit`} className="btn btn-primary"><Icon name="edit" size={15} />Edit Project</Link>}
          {isSenior && <button className="btn btn-danger" onClick={() => setConfirm(true)}><Icon name="trash" size={15} />Delete</button>}
        </div>
      </div>

      {actionMsg && <div className={`alert ${actionMsg.type}`}>{actionMsg.text}</div>}

      <div className="grid-4">
        <div className="kpi-card highlight"><div><div className="kpi-label">Overall Progress</div><div className="kpi-value">{p.progress}%</div><div style={{ marginTop: 8, width: 150 }}><Progress value={p.progress} /></div></div></div>
        <div className="kpi-card"><span className="kpi-icon blue"><Icon name="check" size={20} /></span><div><div className="kpi-label">Total Tasks</div><div className="kpi-value">{p.totalTasks}</div></div></div>
        <div className="kpi-card"><span className="kpi-icon green"><Icon name="checkCircle" size={20} /></span><div><div className="kpi-label">Completed</div><div className="kpi-value">{p.completedTasks}</div><div className="kpi-sub">{pending} pending</div></div></div>
        <div className="kpi-card"><span className="kpi-icon red"><Icon name="bug" size={20} /></span><div><div className="kpi-label">Bug Reports</div><div className="kpi-value">{bugs.length}</div></div></div>
      </div>

      <div className="detail-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card">
            <div className="card-head"><h3>Description &amp; Requirements</h3></div>
            <p className="pre">{p.description || "No description."}</p>
            {p.requirements && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Project Requirements</div>
                <p className="pre">{p.requirements}</p>
              </div>
            )}
          </div>

          {/* Project Files / Attachments */}
          <div className="card">
            <div className="card-head">
              <h3>Project Files ({p.attachments?.length || 0})</h3>
              {isSenior && (
                <>
                  <button className="btn btn-outline btn-sm" style={{ marginLeft: "auto" }} disabled={busy} onClick={() => fileRef.current.click()}>
                    <Icon name="upload" size={14} /> Upload Files
                  </button>
                  <input ref={fileRef} type="file" multiple hidden onChange={uploadFiles} />
                </>
              )}
            </div>
            {!p.attachments?.length ? (
              <p className="muted">No files uploaded yet. Authorized Senior Developers can attach requirements, PDFs, designs, or ZIPs.</p>
            ) : (
              p.attachments.map((f) => (
                <div key={f._id} className="list-row">
                  <span className="icon-tile" style={{ width: 34, height: 34 }}><Icon name="paperclip" size={15} /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.originalName}</div>
                    <div className="muted" style={{ fontSize: 11.5 }}>{formatBytes(f.size)} • Uploaded {formatDate(f.uploadedAt)}</div>
                  </div>
                  <button className="btn btn-outline btn-sm" onClick={() => downloadFile(f)}><Icon name="download" size={13} /> Download</button>
                  {isSenior && (
                    <button className="btn btn-ghost btn-icon btn-sm" style={{ color: "#f27777" }} onClick={() => deleteFile(f._id)} aria-label="Delete file">
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Milestones */}
          <div className="card">
            <div className="card-head"><h3>Milestones ({milestones.length})</h3></div>
            {isSenior && (
              <form className="toolbar" style={{ marginBottom: 12 }} onSubmit={addMilestone}>
                <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="Add a milestone..." value={msForm.title} onChange={(e) => setMsForm({ ...msForm, title: e.target.value })} />
                <input type="date" className="input" style={{ width: 160 }} value={msForm.targetDate} onChange={(e) => setMsForm({ ...msForm, targetDate: e.target.value })} />
                <button className="btn btn-primary btn-sm">Add</button>
              </form>
            )}
            {milestones.length === 0 ? <p className="muted">No milestones yet.</p> : milestones.map((m) => (
              <div key={m._id} className="list-row">
                <button className="btn-ghost btn-icon btn-sm" onClick={() => isSenior && toggleMilestone(m)} aria-label="Toggle milestone">
                  <Icon name={m.status === "Completed" ? "checkCircle" : "flag"} size={16} style={{ color: m.status === "Completed" ? "var(--neon)" : "var(--muted)" }} />
                </button>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, textDecoration: m.status === "Completed" ? "line-through" : "none" }}>{m.title}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>Target: {formatDate(m.targetDate, true)}</div>
                </div>
                <Badge value={m.status} />
              </div>
            ))}
          </div>

          {/* Related Tasks */}
          <div className="card">
            <div className="card-head">
              <h3>Related Tasks ({tasks.length})</h3>
              {isSenior && <Link href={`/tasks/new?project=${id}`} className="link">+ Add Task</Link>}
            </div>
            {tasks.length === 0 && <p className="muted">No tasks in this project yet.</p>}
            {tasks.map((t) => (
              <Link key={t._id} href={`/tasks/${t._id}`} className="list-row">
                <span className="icon-tile" style={{ width: 30, height: 30 }}><Icon name="check" size={14} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, textDecoration: t.status === "Completed" ? "line-through" : "none" }}>{t.title}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Due {formatDate(t.dueDate)} {t.assignedTo?.name ? `• Assigned to ${t.assignedTo.name}` : ""}
                  </div>
                </div>
                <Badge value={t.priority} />
                <Badge value={t.status} />
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Project Information</h3></div>
          <div className="info-list">
            <div className="row"><span>Category</span><span>{p.category}</span></div>
            <div className="row"><span>Status</span><Badge value={p.status} /></div>
            {p.team?.name && <div className="row"><span>Team</span><Link href={`/teams/${p.team._id}`} style={{ color: "var(--neon)" }}>{p.team.name}</Link></div>}
            <div className="row"><span>Start Date</span><span>{formatDate(p.startDate, true)}</span></div>
            <div className="row"><span>Deadline</span><span>{formatDate(p.deadline, true)}</span></div>
            <div className="row"><span>Pending Tasks</span><span>{pending}</span></div>
            <div className="row"><span>Created</span><span>{formatDate(p.createdAt, true)}</span></div>
          </div>
          <div style={{ marginTop: 16 }}>
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Technologies Used</div>
            {p.technologies?.length ? p.technologies.map((t) => <span key={t} className="tag">{t}</span>) : <span className="muted">—</span>}
          </div>
          {p.team && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Assigned Members ({p.assignedMembers?.length || 0})</div>
              {!p.assignedMembers?.length ? (
                <span className="muted" style={{ fontSize: 12.5 }}>No specific members assigned yet.</span>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {p.assignedMembers.map((m) => (
                    <span key={m._id} className="badge green" style={{ fontSize: 12 }}>
                      {m.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        title="Delete project?"
        text={`“${p.name}” and its ${tasks.length} tasks and ${bugs.length} bug reports will be permanently deleted.`}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}
