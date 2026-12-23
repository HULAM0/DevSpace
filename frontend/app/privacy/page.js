import Link from "next/link";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";

export const metadata = {
  title: "Privacy Policy – DevSpace",
};

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", padding: "32px 20px 64px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <Logo fontSize={22} size={10} />
          <Link href="/" className="btn btn-outline btn-sm"><Icon name="back" size={14} />Back to Home</Link>
        </div>

        <div className="card" style={{ padding: "32px 28px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <span className="badge green" style={{ marginBottom: 10 }}>Policy Version 2026-01</span>
            <h1 style={{ fontSize: 30, fontWeight: 600 }}>Privacy Policy</h1>
            <p className="muted" style={{ marginTop: 6 }}>Last updated: January 2026 • © 2026 Hulaxis</p>
          </div>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>1. Information We Collect</h2>
            <p className="text-2">
              DevSpace only stores the information you voluntarily provide to use the application: your full name, username,
              email address, securely hashed password, optional job title, optional bio, optional 256×256 profile picture,
              theme preference, notification preferences, and the projects, tasks, bugs, and activity logs you create.
              We also record the Terms &amp; Privacy Policy version and acceptance timestamp when you register.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>2. How We Use Your Information</h2>
            <p className="text-2">
              Your data is used strictly to provide DevSpace features such as authentication, project/task/bug management,
              in-app notifications, deadline reminders, and dashboard statistics. We do not sell, rent, or share your
              personal information with advertisers or third-party data brokers.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>3. Security &amp; Passwords</h2>
            <p className="text-2">
              Passwords are hashed using <code>bcryptjs</code> before being stored in MongoDB. Plain-text passwords are never
              saved or returned by the API. Authentication uses signed JSON Web Tokens (JWT) and protected routes enforce
              strict user ownership and administrator role checks on the backend.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>4. Browser Storage &amp; Cookies</h2>
            <p className="text-2">
              DevSpace uses necessary browser storage (<code>localStorage</code> or <code>sessionStorage</code>) to keep
              you signed in. Optional preference storage remembers your selected dark or light theme. We do not use
              third-party analytics, tracking pixels, or advertising cookies.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>5. In-App Notifications Only</h2>
            <p className="text-2">
              All notifications and deadline reminders are delivered inside the DevSpace app only. DevSpace does not
              connect to Gmail, SMTP servers, or external email notification providers.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>6. Your Controls</h2>
            <p className="text-2">
              You can update your profile details, change your password, toggle notification preferences, or switch themes
              at any time from <strong>Profile</strong> and <strong>Settings</strong>. Administrators can deactivate or
              remove accounts when required for platform management.
            </p>
          </section>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/terms" className="btn btn-outline btn-sm">Read Terms &amp; Conditions</Link>
            <Link href="/register" className="btn btn-primary btn-sm">Create an Account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
