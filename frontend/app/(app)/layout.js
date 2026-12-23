"use client";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import ProjectCompletionPopup from "@/components/ProjectCompletionPopup";
import TeamInvitationPopup from "@/components/TeamInvitationPopup";
import { Loader } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

function titleFor(path) {
  if (path.startsWith("/admin/users")) return "Manage Users";
  if (path.startsWith("/admin")) return "Admin Dashboard";
  if (path.startsWith("/teams")) return "Teams";
  if (path.startsWith("/my-tasks")) return "My Assigned Tasks";
  if (path.startsWith("/reviews")) return "Review Submissions";
  if (path.startsWith("/team-activity")) return "Team Activity";
  if (path.startsWith("/team-chat")) return "Team Chat";
  if (path.startsWith("/projects/new")) return "New Project";
  if (path.startsWith("/projects")) return "Projects";
  if (path.startsWith("/tasks")) return "Tasks";
  if (path.startsWith("/bugs")) return "Bug Tracking";
  if (path.startsWith("/notifications")) return "Notifications";
  if (path.startsWith("/profile")) return "Profile";
  if (path.startsWith("/settings")) return "Settings";
  return "Dashboard";
}

const DISMISSED_INVITES_KEY = "devspace_dismissed_invites";
function readDismissedInvites() {
  try {
    return JSON.parse(localStorage.getItem(DISMISSED_INVITES_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveDismissedInvite(id) {
  try {
    const next = Array.from(new Set([...readDismissedInvites(), id]));
    localStorage.setItem(DISMISSED_INVITES_KEY, JSON.stringify(next));
  } catch {}
}

export default function AppLayout({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [openBugs, setOpenBugs] = useState(0);
  const [notes, setNotes] = useState({ items: [], unread: 0, pendingPopups: [] });
  const [popup, setPopup] = useState(null);
  const [invitePopup, setInvitePopup] = useState(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const reloadNotes = useCallback(() => {
    if (!user) return;
    api
      .get("/users/me/notifications")
      .then((r) => {
        setNotes(r.data);
        if (r.data.pendingPopups?.length > 0) {
          setPopup((curr) => curr || r.data.pendingPopups[0]);
        }
      })
      .catch(() => {});
  }, [user]);

  const checkPendingInvites = useCallback(() => {
    if (!user) return;
    api
      .get("/invitations")
      .then((r) => {
        const dismissed = readDismissedInvites();
        const list = (r.data.invitations || []).filter((i) => !dismissed.includes(i._id));
        if (list.length > 0) setInvitePopup((curr) => curr || list[0]);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (user) {
      api.get("/bugs").then((r) => setOpenBugs(r.data.summary.open)).catch(() => {});
      reloadNotes();
      checkPendingInvites();
    }
  }, [user, pathname, reloadNotes, checkPendingInvites]);

  useEffect(() => {
    const onPrompt = (e) => {
      if (e.detail) {
        setPopup(e.detail);
        reloadNotes();
      }
    };
    window.addEventListener("devspace:completion-prompt", onPrompt);
    return () => window.removeEventListener("devspace:completion-prompt", onPrompt);
  }, [reloadNotes]);

  if (loading || !user) return <Loader />;

  return (
    <div className="app-shell">
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        openBugs={openBugs}
        unreadNotes={notes.unread || 0}
      />
      <div className="main">
        <Topbar title={titleFor(pathname)} onMenu={() => setMenuOpen(true)} notes={notes} reloadNotes={reloadNotes} />
        <main className="page">{children}</main>
      </div>
      <ProjectCompletionPopup
        prompt={popup}
        onClose={() => setPopup(null)}
        onCompleted={() => {
          reloadNotes();
          router.refresh();
        }}
      />
      <TeamInvitationPopup
        invitation={invitePopup}
        onDismiss={(invId) => {
          if (invId) saveDismissedInvite(invId);
          setInvitePopup(null);
        }}
        onJoined={(teamId) => {
          if (invitePopup?._id) saveDismissedInvite(invitePopup._id);
          setInvitePopup(null);
          reloadNotes();
          if (teamId) router.push(`/teams/${teamId}`);
        }}
      />
    </div>
  );
}
