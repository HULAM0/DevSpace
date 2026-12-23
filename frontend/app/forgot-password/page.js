"use client";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import Icon from "@/components/Icon";

// Password reset by email needs an email service (e.g. Nodemailer + SMTP),
// which is outside the scope of this version. This page explains that clearly.
export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <div className="auth-box">
        <span className="icon-tile big"><Icon name="lock" size={22} /></span>
        <h1>Forgot your password?</h1>
        <p className="muted">
          Password reset by email is not available in this version of DevSpace. If you are logged in on another device,
          you can change your password from <b>Settings → Change Password</b>.
        </p>
        <Link href="/login" className="btn btn-primary" style={{ height: 46 }}><Icon name="back" size={16} />Back to Login</Link>
      </div>
    </AuthShell>
  );
}
