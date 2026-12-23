"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Badge, Loader, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { BUG_STATUSES, formatDate } from "@/lib/utils";

function Section({ title, text }) {
  return (
    <div className="card">
      <div className="card-head"><h3>{title}</h3></div>
      <p className="pre">{text || <span className="muted">Not provided.</span>}</p>
    </div>
  );
}

export default function BugDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, loading, error, reload, setData } = useApi(`/bugs/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const b = data?.bug;
  const canManage = Boolean(data?.canManage);
  const teamId = b?.team?._id || b?.team || b?.project?.team || "";
  const { data: teamData } = useApi(teamId ? `/teams/${teamId}` : null);
  const canAssign = Boolean(canManage && teamId);

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const changeStatus = async (status) => {
    try {
      const res = await api.patch(`/bugs/${id}/status`, { status });
      setData({ bug: { ...res.data.bug, project: b.project, assignedTo: b.assignedTo } });
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const changeAssignee = async (assignedTo) => {
    setActionError("");
    try {
      await api.put(`/bugs/${id}`, { assignedTo });
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/bugs/${id}`);
      router.push("/bugs");
    } catch (err) {
      setActionError(errorMessage(err));
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <>
      <Link href={b.assignedTo ? "/my-bugs" : "/bugs"} className="back-link"><Icon name="back" size={15} />Back to {b.assignedTo ? "My Assigned Bugs" : "Bugs"}</Link>
      <div className="page-head">
        <span className="icon-tile big red"><Icon name="bug" size={22} /></span>
        <div>
          <h1>{b.title}</h1>
          <p>In <Link href={`/projects/${b.project?._id}`} style={{ color: "var(--accent-light)" }}>{b.project?.name}</Link></p>
        </div>
        <div className="actions">
          {canManage && (
            <>
              <Link href={`/bugs/${id}/edit`} className="btn btn-primary"><Icon name="edit" size={15} />Edit Bug</Link>
              <button className="btn btn-danger" onClick={() => setConfirm(true)}><Icon name="trash" size={15} />Delete Bug</button>
            </>
          )}
        </div>
      </div>

      {actionError && <div className="alert error">{actionError}</div>}

      <div className="detail-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Section title="Full Description" text={b.description} />
          <Section title="Steps to Reproduce" text={b.stepsToReproduce} />
          <div className="grid-2">
            <Section title="Expected Result" text={b.expectedResult} />
            <Section title="Actual Result" text={b.actualResult} />
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Details</h3></div>
          <div className="info-list">
            <div className="row"><span>Related Project</span><span>{b.project?.name}</span></div>
            <div className="row"><span>Assigned To</span><span>{b.assignedTo?.name || "Unassigned"}</span></div>
            <div className="row"><span>Severity</span><Badge value={b.severity} /></div>
            <div className="row"><span>Priority</span><Badge value={b.priority || "Medium"} /></div>
            <div className="row"><span>Current Status</span><Badge value={b.status} dot /></div>
            <div className="row"><span>Reported Date</span><span>{formatDate(b.createdAt, true)}</span></div>
            <div className="row"><span>Last Updated</span><span>{formatDate(b.updatedAt, true)}</span></div>
            {b.resolvedAt && <div className="row"><span>Resolved</span><span>{formatDate(b.resolvedAt, true)}</span></div>}
          </div>
          <div className="field" style={{ marginTop: 18 }}>
            <label>Update Status</label>
            <select className="select" value={b.status} onChange={(e) => changeStatus(e.target.value)}>
              {BUG_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          {canAssign && (
            <div className="field" style={{ marginTop: 14 }}>
              <label>Assign To</label>
              <select className="select" value={b.assignedTo?._id || ""} onChange={(e) => changeAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {(teamData?.members || []).map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name} ({m.isOwner ? "Owner" : m.teamRole === "senior" ? "Senior" : "Junior"})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog open={confirm} title="Delete bug report?" text={`“${b.title}” will be permanently deleted.`}
        busy={busy} onConfirm={remove} onCancel={() => setConfirm(false)} />
    </>
  );
}
