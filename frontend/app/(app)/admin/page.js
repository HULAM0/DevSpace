"use client";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Avatar, Badge, Loader, PageLoaderError } from "@/components/ui";
import { StatCard, LineChart, Gauge } from "@/components/charts";
import useApi from "@/lib/useApi";
import { useAuth } from "@/context/AuthContext";
import { formatDate, timeAgo } from "@/lib/utils";

const TYPE_ICON = { project: "folder", task: "check", bug: "bug" };

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(user?.accountRole === "admin" ? "/admin/stats" : null);

  if (user?.accountRole !== "admin") {
    return (
      <div className="card" style={{ padding: 28, textAlign: "center" }}>
        <span className="icon-tile red big" style={{ margin: "0 auto 12px" }}><Icon name="shield" size={22} /></span>
        <h2>Access Denied</h2>
        <p className="muted" style={{ marginTop: 6 }}>Administrator permission is required to view this page.</p>
        <Link href="/dashboard" className="btn btn-primary btn-sm" style={{ marginTop: 16 }}>Back to Dashboard</Link>
      </div>
    );
  }

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const { stats, monthlyRegistrations, recentUsers, recentActivity } = data;
  const bugPercent = stats.totalBugs ? Math.round((stats.resolvedBugs / stats.totalBugs) * 100) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Manage users and monitor platform activity.</p>
        </div>
        <div className="actions">
          <Link href="/admin/users" className="btn btn-primary"><Icon name="users" size={16} />Manage Users</Link>
        </div>
      </div>

      <div className="grid-4">
        <StatCard
          highlight
          label="Total Users"
          value={stats.totalUsers}
          sub={`${stats.activeUsers} active • ${stats.inactiveUsers} inactive`}
          icon="users"
          tone="green"
          href="/admin/users"
        />
        <StatCard label="Total Teams" value={stats.totalTeams || 0} sub="collaborative teams" icon="users" tone="purple" />
        <StatCard label="Total Projects" value={stats.totalProjects} sub="across all developers" icon="folder" tone="blue" />
        <StatCard label="Total Tasks / Bugs" value={`${stats.totalTasks} / ${stats.totalBugs}`} sub={`${stats.completedTasks} done • ${stats.openBugs} open bugs`} icon="checkCircle" tone="amber" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.8fr) minmax(0, 1fr)", gap: 14 }} className="dash-row">
        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <div className="card-head">
            <h3>Platform Activity — New Registrations</h3>
            <span className="badge green" style={{ marginLeft: "auto" }}>Last 6 Months</span>
          </div>
          <div style={{ marginTop: "auto" }}>
            <LineChart
              values={monthlyRegistrations.map((m) => m.value)}
              labels={monthlyRegistrations.map((m) => m.label.slice(0, 3))}
              height={190}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Recent Registrations</h3><Link href="/admin/users" className="link">View all →</Link></div>
          {recentUsers.length === 0 && <p className="muted">No users registered yet.</p>}
          {recentUsers.slice(0, 5).map((u) => (
            <div key={u.id} className="list-row">
              <Avatar user={u} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.name}</div>
                <div className="muted" style={{ fontSize: 11.5 }}>{formatDate(u.createdAt, true)}</div>
              </div>
              <Badge value={u.isActive ? "Active" : "Inactive"} color={u.isActive ? "teal" : "red"} />
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card">
          <div className="card-head"><h3>Platform Activity Feed</h3></div>
          {recentActivity.length === 0 && <p className="muted">No platform activity yet.</p>}
          {recentActivity.map((a) => (
            <div key={a._id} className="list-row">
              <span className={`icon-tile ${a.type === "bug" ? "red" : ""}`} style={{ width: 32, height: 32, flexShrink: 0 }}>
                <Icon name={TYPE_ICON[a.type] || "clock"} size={15} />
              </span>
              <div style={{ fontSize: 13, flex: 1 }}>
                <span style={{ fontWeight: 600 }}>{a.userName}</span> — {a.message}
                <div className="muted" style={{ fontSize: 11 }}>{timeAgo(a.createdAt)}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-head"><h3>Platform Bug Resolution</h3></div>
          <Gauge percent={bugPercent} leftLabel={`${bugPercent}%`} rightLabel={`${100 - bugPercent}%`} />
          <div style={{ display: "flex", justifyContent: "space-around", marginTop: 16, fontSize: 12 }} className="muted">
            <div>Open<div style={{ fontSize: 18, fontWeight: 600, color: "#f47272" }}>{stats.openBugs}</div></div>
            <div>In Prog.<div style={{ fontSize: 18, fontWeight: 600, color: "#f0b84b" }}>{stats.inProgressBugs}</div></div>
            <div>Resolved<div style={{ fontSize: 18, fontWeight: 600, color: "var(--neon)" }}>{stats.resolvedBugs}</div></div>
          </div>
        </div>
      </div>

      <style>{`@media (max-width: 1000px) { .dash-row { grid-template-columns: 1fr !important; } }`}</style>
    </>
  );
}
