import Link from "next/link";
import "./landing.css";
import Icon from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { Checker } from "@/components/ui";
import { StatCard, BarChart, LineChart, Gauge } from "@/components/charts";
import NewsletterForm from "@/components/NewsletterForm";
import LandingInteractive from "@/components/LandingInteractive";

// Sample numbers used only for the preview pictures on this page
const DEMO_MONTHS = [
  { label: "January", value: 7 }, { label: "February", value: 12 }, { label: "March", value: 18 },
  { label: "April", value: 14 }, { label: "May", value: 10 }, { label: "June", value: 8 }, { label: "July", value: 5 },
];
const DEMO_LINE = [3, 8, 4, 11, 6, 14, 7, 12, 9, 16, 10, 18];
const PINS = [[116, 87], [152, 80], [173, 167], [274, 73], [303, 145], [455, 181], [404, 95]];
const PEOPLE = [
  ["JS", "#d8b48a", "John Smith", "Completed a task in DevSpace App"],
  ["ML", "#e3c0a8", "Marla Loyez", "Reported a new critical bug"],
  ["DC", "#c89a70", "David Chen", "Created project E-Commerce Store"],
  ["AR", "#b98a68", "Aisha Rahman", "Uploaded API documentation"],
];
const TECH = [["code", "Next.js"], ["layers", "React"], ["zap", "Node.js"], ["arrow", "Express"], ["folder", "MongoDB"], ["lock", "JWT"]];

function DashboardPreview() {
  const nav = [["grid", "Dashboard"], ["folder", "Projects"], ["check", "Tasks"], ["bug", "Bugs"], ["users", "Team"], ["settings", "Settings"], ["help", "Help"], ["logout", "Logout"]];
  return (
    // data-theme="dark" keeps the preview dark even if the visitor chose light mode
    <div className="lp-preview" data-theme="dark">
      <div className="lp-preview-side">
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 17, marginBottom: 26 }}><LogoMark size={7} />DevSpace</div>
        {nav.map(([icon, label], i) => (
          <div key={label} className={`lp-preview-item ${i === 0 ? "on" : ""}`}><Icon name={icon} size={15} />{label}</div>
        ))}
      </div>
      <div style={{ flex: 1, padding: "18px 22px", minWidth: 0, color: "#f2f4f0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
          <div style={{ fontSize: 26 }}>Dashboard</div>
          <div style={{ marginLeft: "auto", width: 190, height: 32, borderRadius: 16, background: "#0f2a15", display: "flex", alignItems: "center", gap: 8, padding: "0 12px", fontSize: 11, color: "#b9c4bb" }}><Icon name="search" size={13} />Search</div>
          <span className="round-btn" style={{ width: 32, height: 32 }}><Icon name="sun" size={15} /></span>
          <span className="round-btn" style={{ width: 32, height: 32, background: "none" }}><Icon name="bell" size={15} /></span>
          <span className="avatar">A</span>
        </div>
        <div className="grid-4">
          <StatCard label="Total Projects" value="12" sub="8 active • 4 completed" icon="folder" tone="green" />
          <StatCard label="Pending Tasks" value="8" sub="24 of 32 done" icon="checkCircle" tone="green" />
          <StatCard label="Open Bugs" value="3" sub="28 resolved" icon="bug" tone="red" />
          <StatCard highlight label="Completion Rate" value="75%" sub="24 tasks done" ringPercent={75} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2.2fr) minmax(0,1fr)", gap: 14, marginTop: 14 }}>
          <BarChart title="Monthly Task Completion" data={DEMO_MONTHS.map((m, i) => ({ ...m, secondary: Math.max(2, Math.round(m.value * 0.45 + (i % 2))) }))} height={296} />
          <div className="card" style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Project Progress</div>
            <div style={{ fontSize: 13, marginTop: 6 }}>42%</div>
            <div style={{ fontSize: 10, color: "#8e9c90" }}>This Month <span style={{ color: "#e25555" }}>-5%</span></div>
            <div style={{ marginTop: "auto" }}><LineChart values={DEMO_LINE} labels={["Jan", "Feb", "Mar", "Apr", "May", "Jun"]} height={160} /></div>
          </div>
        </div>
      </div>
      <div className="lp-fade" />
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="lp">
      {/* ---------------- HERO ---------------- */}
      <section className="lp-hero" id="home">
        <div style={{ position: "absolute", left: 0, top: 240 }}><Checker cols={3} rows={3} size={100} fade="right" /></div>
        <div style={{ position: "absolute", right: 0, top: 240 }}><Checker cols={3} rows={3} size={100} offset={5} /></div>
        <div className="lp-wrap">
          <nav className="lp-nav">
            <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 25, fontWeight: 700 }}><LogoMark size={22} /><span>Dev<span style={{ color: "#39e875" }}>Space</span></span></Link>
            <div className="lp-nav-links">
              <a href="#home">Home</a>
              <a href="#how-it-works">How it works</a>
              <a href="#features">Features</a>
              <a href="#contact">Contact</a>
            </div>
            <Link href="/login" className="lp-btn lp-btn-outline" style={{ height: 50, padding: "0 22px", fontSize: 15 }}>Login</Link>
          </nav>
          <div className="lp-hero-text">
            <h1>Manage Projects <span className="gt">with Clarity,</span><br />Control, and <span className="gt">Confidence</span></h1>
            <p className="lp-p" style={{ marginTop: 28 }}>
              All-in-one dashboard to track projects, tasks, and bugs—<br />designed for modern developers who value focus, speed, and insight.
            </p>
            <div style={{ display: "flex", gap: 22, justifyContent: "center", marginTop: 36 }}>
              <Link href="/register" className="lp-btn lp-btn-light">Get Started</Link>
              <a href="#how-it-works" className="lp-btn lp-btn-outline">Watch demo</a>
            </div>
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* ---------------- TECH STRIP ---------------- */}
      <section className="lp-strip">
        <div className="lp-wrap">
          <div style={{ fontSize: 15, color: "#e4e7e2" }}>Built with 6 modern technologies</div>
          <div className="lp-tech">{TECH.map(([i, t]) => <span key={t}><Icon name={i} size={30} stroke={2.2} />{t}</span>)}</div>
        </div>
      </section>

      {/* ---------------- KPIs ---------------- */}
      <section id="features">
        <div className="lp-wrap lp-kpis">
          <div style={{ width: 420, maxWidth: "100%" }}>
            <h2 className="lp-h2">Stay Ahead with<br />Smart KPIs</h2>
            <p className="lp-p" style={{ marginTop: 18 }}>Track your most important<br />metrics at a glance</p>
            <Link href="/register" className="lp-btn lp-btn-green" style={{ marginTop: 32 }}>Start For Free</Link>
          </div>
          <div className="lp-kpi-grid">
            {[["trend", "Completion", "Rate %"], ["folder", "Active vs. Completed", "Projects"], ["check", "Tasks Done vs.", "Pending"], ["bug", "Bug Reports", "(Open vs. Resolved)"]].map(([icon, a, b]) => (
              <div key={a} className="lp-kpi"><span className="lp-kpi-icon"><Icon name={icon} size={22} /></span><span>{a}<br />{b}</span></div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- OVERVIEW ---------------- */}
      <section className="lp-overview" id="how-it-works">
        <div className="lp-wrap">
          <h2 className="lp-h2">Workspace Overview, Simplified</h2>
          <p className="lp-p" style={{ marginTop: 18 }}>
            Click any team activity or hover over map pins to explore live project zones.
          </p>
          <LandingInteractive />
        </div>
      </section>

      {/* ---------------- PROGRESS SNAPSHOT ---------------- */}
      <section data-theme="dark">
        <div className="lp-wrap lp-split">
          <div style={{ flex: "0 0 62%", maxWidth: "100%", width: "100%" }}>
            <BarChart title="Tasks Completed per Month" data={DEMO_MONTHS} height={360} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 className="lp-h2">Progress<br />Snapshot in<br />One Click</h2>
            <p className="lp-p" style={{ marginTop: 24 }}>No more messy spreadsheets. See monthly tasks completed vs. overdue in bar charts and understand bug breakdowns (critical, high, medium, low) at a glance.</p>
          </div>
        </div>
      </section>

      {/* ---------------- BUG TRACKING (teal) ---------------- */}
      <section className="lp-teal" data-theme="dark">
        <div className="lp-wrap lp-teal-inner">
          <div style={{ width: 460, maxWidth: "100%" }}>
            <h2 className="lp-h2" style={{ fontSize: 46 }}>Bug Tracking Made<br />Easy</h2>
            <p className="lp-p" style={{ marginTop: 18, color: "#e1eee8" }}>Log, assign, and resolve bug reports with built-in tracking. Stay transparent with your team and teammates while saving time.</p>
            <Link href="/register" className="lp-btn lp-btn-green" style={{ marginTop: 34, height: 50, fontSize: 14.5 }}>Start For Free</Link>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 24, alignItems: "flex-start" }} className="lp-teal-cards">
            <div className="lp-dark-card" style={{ width: 320, marginTop: -40 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>Project Progress</div>
              <div style={{ fontSize: 15, marginTop: 6 }}>42%</div>
              <div style={{ fontSize: 11, color: "#8e9c90" }}>This Month <span style={{ color: "#e25555" }}>-5%</span></div>
              <div style={{ marginTop: 90 }}><LineChart values={DEMO_LINE} labels={["Jan", "Feb", "Mar", "Apr", "May", "Jun"]} height={150} /></div>
            </div>
            <div className="lp-dark-card" style={{ width: 290, padding: 20 }}>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 24 }}>Performance Status</div>
              <Gauge percent={60} leftLabel="60%" rightLabel="40%" />
              <div style={{ display: "flex", gap: 50, marginTop: 20, paddingLeft: 20, fontSize: 12, color: "#b9c4bb" }}>
                <div>Resolved<div style={{ fontSize: 18, color: "#fff", marginTop: 4 }}>143 <span style={{ fontSize: 11, color: "#5fbf7a" }}>19%</span></div></div>
                <div>Open<div style={{ fontSize: 18, color: "#fff", marginTop: 4 }}>97 <span style={{ fontSize: 11, color: "#e25555" }}>-16%</span></div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- NEWSLETTER ---------------- */}
      <section className="lp-news-wrap" id="contact">
        <div className="lp-wrap">
          <div className="lp-news">
            <svg style={{ position: "absolute", left: 0, top: 0 }} width="400" height="160" aria-hidden="true">
              <g fill="none" stroke="rgba(255,255,255,.12)">{[60, 100, 140, 180, 220, 260, 300, 340, 380].map((r) => <circle key={r} cx="60" cy="-40" r={r} />)}</g>
            </svg>
            <h2 className="lp-h2" style={{ position: "relative", fontSize: 46 }}>Subscribe to our newsletter</h2>
            <div style={{ position: "relative" }}><NewsletterForm /></div>
          </div>
        </div>
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-top" style={{ display: "flex" }}>
            <div style={{ width: 420, maxWidth: "100%" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 25, fontWeight: 700 }}><LogoMark size={22} /><span>Dev<span style={{ color: "#39e875" }}>Space</span></span></div>
              <p style={{ fontSize: 16, color: "#c9d0c8", lineHeight: 1.7, marginTop: 26 }}>DevSpace gives you the tools and<br />workspace you need to build and<br />manage your software projects.</p>
              <div style={{ display: "flex", gap: 12, marginTop: 40 }}>
                {["X", "f", "in", "gh"].map((s) => (
                  <a key={s} href="#contact" className="lp-social" aria-label={s}>{s}</a>
                ))}
              </div>
            </div>
            <div className="lp-footer-cols">
              <div><div style={{ fontSize: 21, marginBottom: 22 }}>Company</div><a href="#home">About</a><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#contact">Contact</a></div>
              <div><div style={{ fontSize: 21, marginBottom: 22 }}>Product</div><Link href="/dashboard">Dashboard</Link><Link href="/projects">Projects</Link><Link href="/tasks">Tasks</Link><Link href="/bugs">Bug Tracking</Link></div>
              <div><div style={{ fontSize: 21, marginBottom: 22 }}>Account</div><Link href="/login">Login</Link><Link href="/register">Register</Link><Link href="/profile">Profile</Link><Link href="/settings">Settings</Link></div>
            </div>
          </div>
          <div style={{ borderTop: "1px solid #2a2e28", marginTop: 100, paddingTop: 30, textAlign: "center", fontSize: 14, color: "#aeb4ac", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18 }}>
            <span>© Copyright 2026, All Rights Reserved by Hulaxis</span>
            <Link href="/privacy" style={{ color: "#c9d0c8", textDecoration: "underline" }}>Privacy Policy</Link>
            <Link href="/terms" style={{ color: "#c9d0c8", textDecoration: "underline" }}>Terms &amp; Conditions</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
