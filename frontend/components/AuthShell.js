"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo, { LogoMark } from "./Logo";
import Icon from "./Icon";
import { useAuth } from "@/context/AuthContext";

function LaptopOrbitIllustration() {
  return (
    <div className="auth-orbit-wrap" aria-hidden="true">
      <svg className="auth-orbit" viewBox="0 0 340 240" fill="none" style={{ maxWidth: 330 }}>
        <defs>
          <radialGradient id="lapGlow" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#39E875" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#1F6B3D" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#040705" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F2A15" />
            <stop offset="100%" stopColor="#061209" />
          </linearGradient>
        </defs>

        <ellipse cx="170" cy="132" rx="145" ry="90" fill="url(#lapGlow)" />

        {/* Orbital rings */}
        <ellipse cx="170" cy="134" rx="134" ry="44" transform="rotate(-10 170 134)" stroke="rgba(57,232,117,0.42)" strokeWidth="1.2" />
        <ellipse cx="170" cy="136" rx="112" ry="30" transform="rotate(6 170 136)" stroke="rgba(185,217,106,0.28)" strokeWidth="1" strokeDasharray="5 7" />

        {/* Orbital glowing dots */}
        <circle cx="52" cy="112" r="4.5" fill="#39E875" />
        <circle cx="294" cy="118" r="4" fill="#B9D96A" />
        <circle cx="242" cy="166" r="3.5" fill="#39E875" />
        <circle cx="102" cy="164" r="3" fill="#8DB25F" />

        {/* Laptop lid */}
        <rect x="98" y="48" width="144" height="92" rx="8" fill="#0B1A0F" stroke="rgba(57,232,117,0.55)" strokeWidth="1.8" />
        <rect x="106" y="56" width="128" height="76" rx="4" fill="url(#screenGrad)" />

        {/* </> on screen */}
        <path d="M150 84L138 95L150 106" stroke="#39E875" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M190 84L202 95L190 106" stroke="#39E875" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M175 78L165 112" stroke="#B9D96A" strokeWidth="3.6" strokeLinecap="round" />

        {/* Laptop base */}
        <path d="M74 146L98 140H242L266 146L258 156H82L74 146Z" fill="#132919" stroke="rgba(57,232,117,0.4)" strokeWidth="1.2" />
        <rect x="148" y="143" width="44" height="4" rx="2" fill="rgba(57,232,117,0.35)" />
      </svg>
    </div>
  );
}

// Reference-matched glassmorphic emerald split-screen auth shell
export default function AuthShell({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const onLogin = pathname === "/login";
  const onRegister = pathname === "/register";

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  return (
    <div className="auth">
      <div className="auth-bg-wave" aria-hidden="true" />
      <div className="auth-frame">
        {/* Left Emerald Branding + Laptop Orbit Panel */}
        <div className="auth-side">
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 23, fontWeight: 700, letterSpacing: "-0.3px" }}>
            <LogoMark size={24} />
            <span>DevSpace</span>
          </div>

          <div style={{ marginTop: 38 }}>
            <h2 style={{ fontSize: 34, lineHeight: 1.18, fontWeight: 600, letterSpacing: "-0.7px" }}>
              Manage Projects with<br />
              Clarity, Control, and <span className="gt">Confidence</span>
            </h2>
            <p style={{ color: "#c9d2ca", fontSize: 14.5, lineHeight: 1.6, marginTop: 12, maxWidth: 370 }}>
              Your complete developer workspace for building better together.
            </p>
          </div>

          <LaptopOrbitIllustration />

          <div style={{ marginTop: "auto", fontSize: 12, color: "#8e9c90" }}>© 2026 Hulaxis</div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-main">
          {(onLogin || onRegister) ? (
            <div className="auth-underline-tabs" role="tablist" aria-label="Authentication mode" style={{ marginBottom: 22 }}>
              <Link href="/login" className={onLogin ? "on" : ""}>Login</Link>
              <Link href="/register" className={onRegister ? "on" : ""}>Sign Up</Link>
            </div>
          ) : (
            <div style={{ marginBottom: 18 }}>
              <Logo fontSize={19} size={18} />
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
