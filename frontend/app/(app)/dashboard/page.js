"use client";
import Link from "next/link";
import Icon from "@/components/Icon";
import { Badge, Loader, PageLoaderError, Progress, EmptyState } from "@/components/ui";
import { StatCard, BarChart, LineChart, Gauge } from "@/components/charts";
import useApi from "@/lib/useApi";
import { useAuth } from "@/context/AuthContext";
import { formatDate, timeAgo } from "@/lib/utils";

const TYPE_ICON = { project: "folder", task: "check", bug: "bug" };
const TODAY = () =>
  new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi("/dashboard");

  if (loading) return <Loader />;
  if (error) return <PageLoaderError error={error} onRetry={reload} />;

  const { stats, monthly, weekly, weeklyChange, thisWeek, recentProjects, activity, upcoming } = data;
  const bugPercent = stats.totalBugs ? Math.round((stats.resolvedBugs / stats.totalBugs) * 100) : 0;

  return (
    <>
      {/* Welcome header + date pill */}
      <div className="page-head" style={{ alignItems: "center" }}>
        <div>
          <h1>Welcome back, {user.name.split(" ")[0]}! 👋</h1>
          <p>Let&apos;s build something amazing today.</p>
        </div>
        <div className="actions" style={{ alignItems: "center" }}>
          <span className="date-pill"><Icon name="cal" size={14} />{TODAY()}</span>
          <Link href="/projects/new" className="btn btn-primary btn-sm"><Icon name="plus" size={15} />New Project</Link>
        </div>
      </div>

      {/* 4 Icon KPI Cards */}
      <div className="grid-4">
        <StatCard
          label="Total Projects"
          value={stats.totalProjects}
          sub={`${stats.activeProjects} active • ${stats.completedProjects} completed`}
          icon="folder"
          tone="green"
          href="/projects"
        />
        <StatCard
          label="Pending Tasks"
          value={stats.pendingTasks}
          sub={`${stats.completedTasks} of ${stats.totalTasks} completed`}
          icon="checkCircle"
          tone="green"
          href="/tasks"
        />
        <StatCard
          label="Open Bugs"
          value={stats.openBugs}
          sub={`${stats.resolvedBugs} resolved total`}
          icon="bug"
          tone="red"
          href="/bugs"
        />
        <StatCard
          highlight
          label="Completion Rate"
          value={`${stats.completionRate}%`}
          sub={`${stats.completedTasks} tasks completed`}
          ringPercent={stats.completionRate}
          href="/tasks"
        />
      </div>

      {/* Row 1: Monthly Task Completion + Task Completion Progress */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.9fr) minmax(0, 1fr)", gap: 14 }} className="dash-row">
        <BarChart
          title="Monthly Task Completion"
          data={monthly}
          height={310}
          primaryLabel="Completed"
          secondaryLabel="Pending"
        />

        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>Task Completion Progress</div>
          <div style={{ fontSize: 16, fontWeight: 600, marginTop: 8 }}>
            {thisWeek} {thisWeek === 1 ? "task" : "tasks"}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
            This Week{" "}
            <span style={{ color: weeklyChange >= 0 ? "var(--neon)" : "#f47272", fontWeight: 600 }}>
              {weeklyChange >= 0 ? "+" : ""}{weeklyChange}%
            </span>
          </div>
          <div style={{ marginTop: "auto", paddingTop: 12 }}>
            <LineChart
              values={(weekly || []).map((w) => w.value)}
              labels={(weekly || []).map((w) => w.label)}
              height={175}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Recent Activity + Upcoming Deadlines */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.9fr) minmax(0, 1fr)", gap: 14 }} className="dash-row">
        <div className="card">
          <div className="card-head">
            <h3>Recent Activity</h3>
            <Link href="/notifications" className="link">View All →</Link>
          </div>
          {activity.length === 0 ? (
            <p className="muted">No activity yet. Create a project to get started.</p>
          ) : (
            activity.slice(0, 4).map((a) => (
              <div key={a._id} className="list-row">
                <span className={`icon-tile ${a.type === "bug" ? "red" : ""}`} style={{ width: 32, height: 32 }}>
                  <Icon name={TYPE_ICON[a.type] || "check"} size={15} />
                </span>
                <div style={{ flex: 1, fontSize: 13.5 }}>{a.message}</div>
                <span className="muted" style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{timeAgo(a.createdAt)}</span>
              </div>
            ))
          )}
        </div>

        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <div className="card-head">
            <h3>Upcoming Deadlines</h3>
            <Link href="/tasks" className="link">View All →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="muted" style={{ marginTop: 8 }}>Nothing due in the next 3 days.</p>
          ) : (
            upcoming.map((t) => (
              <Link key={t._id} href={`/tasks/${t._id}`} className="list-row">
                <span
                  className={`kpi-icon ${t.priority === "Urgent" || t.priority === "High" ? "red" : "amber"}`}
                  style={{ width: 34, height: 34, borderRadius: 9 }}
                >
                  <Icon name="cal" size={15} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</div>
                  <div className="muted" style={{ fontSize: 11.5 }}>{t.project?.name} • due {formatDate(t.dueDate)}</div>
                </div>
                <Badge value={t.priority} />
              </Link>
            ))
          )}
          <div style={{ marginTop: "auto", paddingTop: 14, display: "flex", gap: 8 }}>
            <Link href="/tasks/new" className="btn btn-outline btn-sm" style={{ flex: 1 }}><Icon name="plus" size={14} />Add Task</Link>
            <Link href="/bugs/new" className="btn btn-outline btn-sm" style={{ flex: 1 }}><Icon name="bug" size={14} />Report Bug</Link>
          </div>
        </div>
      </div>

      {/* Row 3: Project Progress Overview + Bug Resolution */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.9fr) minmax(0, 1fr)", gap: 14 }} className="dash-row">
        <div className="card">
          <div className="card-head">
            <h3>Project Progress Overview</h3>
            <Link href="/projects" className="link">View all →</Link>
          </div>
          {recentProjects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              text="Create your first project to see its progress here."
              action={<Link href="/projects/new" className="btn btn-primary btn-sm"><Icon name="plus" size={14} />New Project</Link>}
            />
          ) : (
            recentProjects.map((p) => (
              <Link key={p._id} href={`/projects/${p._id}`} className="list-row">
                <span className="icon-tile grad"><Icon name="code" size={16} /></span>
                <div style={{ width: 210, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{p.completedTasks}/{p.totalTasks} tasks • Due {formatDate(p.deadline)}</div>
                </div>
                <div style={{ flex: 1 }}><Progress value={p.progress} /></div>
                <b style={{ width: 44, textAlign: "right" }}>{p.progress}%</b>
                <span style={{ width: 96, textAlign: "right" }}><Badge value={p.status} /></span>
              </Link>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-head"><h3>Bug Resolution</h3></div>
          <Gauge percent={bugPercent} leftLabel={`${bugPercent}%`} rightLabel={`${100 - bugPercent}%`} />
          <div style={{ display: "flex", justifyContent: "space-around", marginTop: 14, fontSize: 12 }} className="muted">
            <div>Resolved<div style={{ fontSize: 20, fontWeight: 600, color: "var(--neon)" }}>{stats.resolvedBugs}</div></div>
            <div>Open<div style={{ fontSize: 20, fontWeight: 600, color: "#f47272" }}>{stats.openBugs}</div></div>
          </div>
        </div>
      </div>

      <style>{`@media (max-width: 1000px) { .dash-row { grid-template-columns: 1fr !important; } }`}</style>
    </>
  );
}
