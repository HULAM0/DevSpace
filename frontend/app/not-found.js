import Link from "next/link";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, textAlign: "center", padding: 24,
      background: "radial-gradient(ellipse 60% 42% at 50% 72%, rgba(57,232,117,.22), rgba(31,107,61,.16) 45%, transparent 72%), var(--bg)" }}>
      <Logo fontSize={22} size={10} />
      <div style={{ fontSize: 120, fontWeight: 600, lineHeight: 1, letterSpacing: -4 }} className="gt">404</div>
      <h1 style={{ fontSize: 28, fontWeight: 500 }}>Page not found</h1>
      <p className="muted" style={{ maxWidth: 420 }}>The page you are looking for does not exist or has been moved.</p>
      <div style={{ display: "flex", gap: 12 }}>
        <Link href="/" className="btn btn-outline">Go Home</Link>
        <Link href="/dashboard" className="btn btn-primary">Open Dashboard</Link>
      </div>
    </div>
  );
}
