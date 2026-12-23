"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Avatar, Badge, Loader, EmptyState, ConfirmDialog, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import api, { errorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/utils";

export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);

  const query = new URLSearchParams({ search, role, status, page: String(page), limit: "10" }).toString();
  const { data, loading, error, reload } = useApi(currentAdmin?.accountRole === "admin" ? `/admin/users?${query}` : null);

  if (currentAdmin?.accountRole !== "admin") {
    return (
      <div className="card" style={{ padding: 28, textAlign: "center" }}>
        <span className="icon-tile red big" style={{ margin: "0 auto 12px" }}><Icon name="shield" size={22} /></span>
        <h2>Access Denied</h2>
        <p className="muted" style={{ marginTop: 6 }}>Administrator permission is required to view this page.</p>
        <Link href="/dashboard" className="btn btn-primary btn-sm" style={{ marginTop: 16 }}>Back to Dashboard</Link>
      </div>
    );
  }

  const users = data?.users || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  const openDetails = async (u) => {
    setSelectedUser(u);
    setDetailData(null);
    try {
      const res = await api.get(`/admin/users/${u.id}`);
      setDetailData(res.data);
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
      setSelectedUser(null);
    }
  };

  const toggleStatus = async (u) => {
    setBusy(true);
    setActionMsg(null);
    try {
      await api.patch(`/admin/users/${u.id}/status`, { isActive: !u.isActive });
      setActionMsg({ type: "success", text: `${u.name} has been ${u.isActive ? "deactivated" : "activated"}.` });
      reload();
      if (selectedUser?.id === u.id) openDetails({ ...u, isActive: !u.isActive });
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    setActionMsg(null);
    try {
      const res = await api.delete(`/admin/users/${toDelete.id}`);
      setToDelete(null);
      setSelectedUser(null);
      setActionMsg({ type: "success", text: res.data.message });
      reload();
    } catch (err) {
      setActionMsg({ type: "error", text: errorMessage(err) });
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Manage Users</h1>
          <p>Search, filter, activate, deactivate, or remove registered DevSpace accounts.</p>
        </div>
        <div className="actions">
          <Link href="/admin" className="btn btn-outline"><Icon name="back" size={15} />Admin Dashboard</Link>
        </div>
      </div>

      {actionMsg && <div className={`alert ${actionMsg.type}`}>{actionMsg.text}</div>}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="toolbar" style={{ padding: 16, borderBottom: "1px solid var(--border)" }}>
          <div className="input-icon">
            <Icon name="search" size={16} />
            <input
              className="input"
              placeholder="Search name, username, or email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
            <option value="All">All Roles</option>
            <option value="developer">Developer</option>
            <option value="admin">Admin</option>
          </select>
          <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="All">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <span className="muted" style={{ marginLeft: "auto", fontSize: 13 }}>
            {pagination.total} user{pagination.total !== 1 && "s"}
          </span>
        </div>

        {loading && !data ? <Loader /> : error ? (
          <div style={{ padding: 16 }}><PageLoaderError error={error} onRetry={reload} /></div>
        ) : users.length === 0 ? (
          <EmptyState icon="users" title="No users found" text="Try adjusting your search or filter criteria." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = String(u.id) === String(currentAdmin.id);
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                          <Avatar user={u} size={34} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>
                              {u.name} {isSelf && <span className="muted" style={{ fontSize: 11 }}>(you)</span>}
                            </div>
                            <div className="muted" style={{ fontSize: 12 }}>@{u.username} • {u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge value={u.accountRole === "admin" ? "Admin" : "Developer"} color={u.accountRole === "admin" ? "amber" : "green"} />
                        <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>{u.jobTitle}</div>
                      </td>
                      <td>
                        <Badge value={u.isActive ? "Active" : "Inactive"} color={u.isActive ? "teal" : "red"} dot />
                      </td>
                      <td className="muted" style={{ fontSize: 12.5 }}>
                        {u.counts?.projects || 0}p / {u.counts?.tasks || 0}t / {u.counts?.bugs || 0}b
                      </td>
                      <td className="muted">{formatDate(u.createdAt, true)}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openDetails(u)}>View</button>
                          <button
                            className={`btn btn-sm ${u.isActive ? "btn-outline" : "btn-primary"}`}
                            disabled={busy || isSelf}
                            title={isSelf ? "You cannot deactivate yourself" : undefined}
                            onClick={() => toggleStatus(u)}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            className="btn btn-danger btn-icon btn-sm"
                            disabled={busy || isSelf}
                            title={isSelf ? "You cannot delete yourself" : "Delete user"}
                            aria-label="Delete user"
                            onClick={() => setToDelete(u)}
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination.pages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
            <span className="muted" style={{ fontSize: 13 }}>Page {pagination.page} of {pagination.pages}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      {selectedUser && (
        <div className="modal-backdrop" onClick={() => setSelectedUser(null)}>
          <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <Avatar user={selectedUser} size={46} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0 }}>{selectedUser.name}</h3>
                <div className="muted" style={{ fontSize: 12.5 }}>@{selectedUser.username} • {selectedUser.email}</div>
              </div>
              <button className="btn-ghost btn-icon btn-sm" onClick={() => setSelectedUser(null)} aria-label="Close">
                <Icon name="x" size={16} />
              </button>
            </div>
            {!detailData ? <Loader /> : (
              <>
                <div className="info-list">
                  <div className="row"><span>Account Role</span><Badge value={detailData.user.accountRole === "admin" ? "Admin" : "Developer"} color={detailData.user.accountRole === "admin" ? "amber" : "green"} /></div>
                  <div className="row"><span>Job Title</span><span>{detailData.user.jobTitle}</span></div>
                  <div className="row"><span>Status</span><Badge value={detailData.user.isActive ? "Active" : "Inactive"} color={detailData.user.isActive ? "teal" : "red"} /></div>
                  <div className="row"><span>Registered</span><span>{formatDate(detailData.user.createdAt, true)}</span></div>
                  <div className="row"><span>Terms Accepted</span><span>{detailData.user.termsAcceptedVersion ? `${detailData.user.termsAcceptedVersion} (${formatDate(detailData.user.termsAcceptedAt, true)})` : "—"}</span></div>
                  <div className="row"><span>Projects / Tasks / Bugs</span><span>{detailData.counts.projects} / {detailData.counts.tasks} / {detailData.counts.bugs}</span></div>
                </div>
                {detailData.recentProjects?.length > 0 && (
                  <div style={{ marginTop: 14 }}>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Recent Projects</div>
                    {detailData.recentProjects.map((p) => (
                      <div key={p._id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                        <span>{p.name}</span>
                        <Badge value={p.status} />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete user account?"
        text={`“${toDelete?.name}” and all of their projects, tasks, bugs, and notifications will be permanently deleted.`}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
