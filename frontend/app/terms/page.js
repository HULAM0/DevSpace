import Link from "next/link";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";

export const metadata = {
  title: "Terms & Conditions – DevSpace",
};

export default function TermsPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", padding: "32px 20px 64px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <Logo fontSize={22} size={10} />
          <Link href="/" className="btn btn-outline btn-sm"><Icon name="back" size={14} />Back to Home</Link>
        </div>

        <div className="card" style={{ padding: "32px 28px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <span className="badge green" style={{ marginBottom: 10 }}>Terms Version 2026-01</span>
            <h1 style={{ fontSize: 30, fontWeight: 600 }}>Terms &amp; Conditions</h1>
            <p className="muted" style={{ marginTop: 6 }}>Last updated: January 2026 • © 2026 Hulaxis</p>
          </div>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>1. Acceptance of Terms</h2>
            <p className="text-2">
              By creating an account or using DevSpace – Developer Management System, you agree to these Terms &amp;
              Conditions and our Privacy Policy.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>2. Accounts &amp; Responsibilities</h2>
            <p className="text-2">
              Normal registration creates a standard Developer account. You are responsible for keeping your password
              confidential and for all activity performed under your account. Do not attempt to gain unauthorized access
              to other users&apos; data or administrator features.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>3. Acceptable Use</h2>
            <p className="text-2">
              You agree to use DevSpace lawfully to manage software projects, tasks, and bug reports. Abuse of the API,
              automated scraping, or attempts to bypass authentication or security controls may result in account
              deactivation or deletion by an administrator.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>4. Service Scope</h2>
            <p className="text-2">
              DevSpace is provided as a full-stack academic/semester project “as is” without warranties of uninterrupted
              availability. Password reset by email and external email notifications are not included in this version.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>5. Updates to These Terms</h2>
            <p className="text-2">
              We may update these Terms from time to time. Updated versions will be posted on this page with a revised
              version identifier.
            </p>
          </section>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/privacy" className="btn btn-outline btn-sm">Read Privacy Policy</Link>
            <Link href="/register" className="btn btn-primary btn-sm">Create an Account</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
