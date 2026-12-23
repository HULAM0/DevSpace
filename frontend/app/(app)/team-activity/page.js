"use client";
import Icon from "@/components/Icon";
import { Avatar, Loader, EmptyState, PageLoaderError } from "@/components/ui";
import useApi from "@/lib/useApi";
import { timeAgo } from "@/lib/utils";

const TYPE_ICON = {
  team: "users",
  project: "folder",
  task: "check",
  bug: "bug",
  comment: "message",
  submission: "upload",
  milestone: "flag",
};

export default function TeamActivityPage() {
  const { data, loading, error, reload } = useApi("/activity/teams");
  const activities = data?.activities || [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Team Activity</h1>
          <p>Live history of invitations, role changes, projects, assignments, comments, and reviews across your teams.</p>
        </div>
      </div>

      <div className="card">
        {loading ? <Loader /> : error ? (
          <PageLoaderError error={error} onRetry={reload} />
        ) : activities.length === 0 ? (
          <EmptyState icon="clock" title="No team activity yet" text="Create a team or invite developers to start seeing collaboration history here." />
        ) : (
          activities.map((a) => (
            <div key={a._id} className="list-row" style={{ gap: 12 }}>
              <Avatar user={a.owner} size={34} />
              <span className="icon-tile" style={{ width: 32, height: 32 }}>
                <Icon name={TYPE_ICON[a.type] || "clock"} size={14} />
              </span>
              <div style={{ flex: 1, fontSize: 13.5 }}>
                <b>{a.owner?.name}</b> — {a.message}
                <div className="muted" style={{ fontSize: 11.5 }}>{a.team?.name}</div>
              </div>
              <span className="muted" style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{timeAgo(a.createdAt)}</span>
            </div>
          ))
        )}
      </div>
    </>
  );
}
