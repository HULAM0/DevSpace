import Icon from "@/components/Icon";

export const metadata = {
  title: "Team Chat (Coming Soon) – DevSpace",
};

export default function TeamChatPage() {
  return (
    <div className="card" style={{ padding: "64px 28px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <span className="kpi-icon amber" style={{ width: 62, height: 62, borderRadius: 18 }}>
        <Icon name="message" size={28} />
      </span>
      <span className="badge amber">Coming Soon</span>
      <h1 style={{ fontSize: 28, fontWeight: 700 }}>Team Chat</h1>
      <p className="muted" style={{ maxWidth: 460, fontSize: 14.5, lineHeight: 1.6 }}>
        Real-time team chat is planned for a future version of DevSpace. In the meantime, you can keep all work-related
        discussions organized inside each task&apos;s <strong>Comments &amp; Discussion</strong> section.
      </p>
    </div>
  );
}
