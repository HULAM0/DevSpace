"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";

// ---------- Circular SVG Donut Ring for Completion Rate ----------
export function DonutRing({ percent = 0, size = 46, stroke = 5 }) {
  const p = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (p / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0, transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--neon)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset .5s cubic-bezier(.4,0,.2,1)", filter: "drop-shadow(0 0 6px rgba(57,232,117,0.45))" }}
      />
    </svg>
  );
}

// ---------- Icon Stat Card ----------
export function StatCard({ label, value, sub, icon = "folder", tone = "green", ringPercent, highlight, href }) {
  const content = (
    <div className={`kpi-card ${highlight ? "highlight" : ""}`}>
      {ringPercent !== undefined ? (
        <DonutRing percent={ringPercent} size={46} stroke={5} />
      ) : (
        <span className={`kpi-icon ${tone}`}>
          <Icon name={icon} size={21} />
        </span>
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {sub && <div className="kpi-sub">{sub}</div>}
      </div>
    </div>
  );
  return href ? <Link href={href} style={{ display: "block" }}>{content}</Link> : content;
}

// ---------- Interactive Grouped Bar Chart (balanced spacing + centered single bars) ----------
export function BarChart({ title, data = [], height = 290, showLegend = true, secondaryLabel = "Pending", primaryLabel = "Completed" }) {
  const [hovered, setHovered] = useState(null);
  const maxVal = Math.max(4, ...data.flatMap((d) => [d.value || 0, d.secondary || 0]));
  const top = Math.ceil((maxVal + 1) / 4) * 4;
  const ticks = [top, Math.round((top * 3) / 4), Math.round(top / 2), Math.round(top / 4), 0];
  const hasAnySecondary = data.some((d) => (d.secondary || 0) > 0);

  return (
    <div className="card" style={{ height, display: "flex", flexDirection: "column" }}>
      <div className="card-head" style={{ marginBottom: 18 }}>
        <h3>{title}</h3>
        {hovered !== null && data[hovered] ? (
          <span
            style={{
              marginLeft: "auto",
              fontSize: 12,
              fontWeight: 600,
              color: "#39e875",
              background: "rgba(57,232,117,0.12)",
              border: "1px solid rgba(57,232,117,0.3)",
              padding: "3px 10px",
              borderRadius: 20,
              transition: "all .22s ease",
            }}
          >
            {data[hovered].label}: {data[hovered].value} {primaryLabel}
            {hasAnySecondary ? ` • ${data[hovered].secondary || 0} ${secondaryLabel}` : ""}
          </span>
        ) : showLegend ? (
          <div style={{ marginLeft: "auto", display: "flex", gap: 14, fontSize: 12, color: "var(--muted)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <i style={{ width: 9, height: 9, borderRadius: 2, background: "var(--neon)", display: "inline-block" }} />
              {primaryLabel}
            </span>
            {hasAnySecondary && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <i style={{ width: 9, height: 9, borderRadius: 2, background: "#1f6b3d", display: "inline-block" }} />
                {secondaryLabel}
              </span>
            )}
          </div>
        ) : null}
      </div>

      <div style={{ flex: 1, display: "flex", gap: 10, minHeight: 0 }}>
        {/* Y-axis */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", paddingBottom: 26, width: 26, textAlign: "right" }}>
          {ticks.map((t, i) => (
            <span key={i} style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1 }}>{t}</span>
          ))}
        </div>

        {/* Plot */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div
            style={{ flex: 1, position: "relative", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 6, borderBottom: "1px solid var(--border)", padding: "0 6px" }}
            onMouseLeave={() => setHovered(null)}
          >
            {/* Gridlines */}
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "space-between", pointerEvents: "none" }}>
              {ticks.map((_, i) => (
                <div key={i} style={{ borderTop: i < ticks.length - 1 ? "1px dashed var(--border)" : "none" }} />
              ))}
            </div>

            {data.map((d, idx) => {
              const isHover = hovered === idx;
              const dimmed = hovered !== null && !isHover;
              const showSec = (d.secondary || 0) > 0;
              const pH = Math.max(d.value > 0 ? 4 : 0, (d.value / top) * 100);
              const sH = Math.max(showSec ? 4 : 0, ((d.secondary || 0) / top) * 100);
              return (
                <div
                  key={d.label}
                  onMouseEnter={() => setHovered(idx)}
                  onClick={() => setHovered(hovered === idx ? null : idx)}
                  style={{
                    position: "relative",
                    zIndex: 1,
                    flex: 1,
                    height: "100%",
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                    gap: 6,
                    cursor: "pointer",
                    opacity: dimmed ? 0.48 : 1,
                    transition: "opacity .24s cubic-bezier(.4,0,.2,1)",
                  }}
                >
                  <div
                    style={{
                      width: showSec ? "38%" : "52%",
                      maxWidth: showSec ? 34 : 44,
                      height: `${pH}%`,
                      borderRadius: "7px 7px 2px 2px",
                      background: isHover
                        ? "linear-gradient(180deg, #74ff9f 0%, #28b861 100%)"
                        : "linear-gradient(180deg, #39e875 0%, #1f6b3d 100%)",
                      boxShadow: isHover
                        ? "0 0 22px rgba(57,232,117,0.55)"
                        : d.value > 0 ? "0 0 10px rgba(57,232,117,0.18)" : "none",
                      transform: isHover ? "scaleY(1.03)" : "scaleY(1)",
                      transformOrigin: "bottom",
                      transition: "height .45s cubic-bezier(.4,0,.2,1), transform .24s cubic-bezier(.4,0,.2,1), box-shadow .24s ease, background .24s ease",
                    }}
                  />
                  {showSec && (
                    <div
                      style={{
                        width: "38%",
                        maxWidth: 34,
                        height: `${sH}%`,
                        borderRadius: "7px 7px 2px 2px",
                        background: isHover
                          ? "linear-gradient(180deg, #3f8a52 0%, #184a28 100%)"
                          : "linear-gradient(180deg, #2d5a33 0%, #11301b 100%)",
                        transform: isHover ? "scaleY(1.03)" : "scaleY(1)",
                        transformOrigin: "bottom",
                        transition: "height .45s cubic-bezier(.4,0,.2,1), transform .24s cubic-bezier(.4,0,.2,1)",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* X-axis */}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6, padding: "8px 6px 0" }}>
            {data.map((d, idx) => (
              <span
                key={d.label}
                onMouseEnter={() => setHovered(idx)}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontSize: 11.5,
                  cursor: "pointer",
                  fontWeight: hovered === idx ? 700 : 400,
                  color: hovered === idx ? "var(--neon)" : "var(--muted)",
                  transition: "color .22s ease",
                }}
              >
                {d.label.slice(0, 3)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Interactive Smooth Emerald Area Line Chart (crisp circular HTML hover dot) ----------
export function LineChart({ values = [], labels, width = 320, height = 160 }) {
  const [hovered, setHovered] = useState(null);
  const safeVals = values.length ? values : [0, 0];
  const max = Math.max(1, ...safeVals);
  const step = width / Math.max(1, safeVals.length - 1);
  const pts = safeVals.map((v, i) => [i * step, height - 14 - (v / max) * (height - 54)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }

  const activeX = hovered !== null ? (hovered / Math.max(1, safeVals.length - 1)) * 100 : 0;
  const activeY = hovered !== null ? (pts[hovered][1] / height) * 100 : 0;
  const activeLabel = hovered !== null ? (labels?.[hovered] || `P${hovered + 1}`) : null;
  const activeVal = hovered !== null ? safeVals[hovered] : null;

  return (
    <div style={{ position: "relative" }} onMouseLeave={() => setHovered(null)}>
      {hovered !== null && (
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 2,
            fontSize: 11.5,
            fontWeight: 600,
            color: "#39e875",
            background: "rgba(11, 26, 15, 0.94)",
            border: "1px solid rgba(57, 232, 117, 0.38)",
            borderRadius: 20,
            padding: "2px 10px",
            pointerEvents: "none",
            zIndex: 4,
            transition: "opacity .2s ease",
          }}
        >
          {activeLabel}: {activeVal}
        </div>
      )}

      <div style={{ position: "relative", height }}>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: "block" }}>
          <defs>
            <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#39e875" stopOpacity=".42" />
              <stop offset="1" stopColor="#08130b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${d} L${width},${height} L0,${height} Z`} fill="url(#emeraldAreaFill)" />
          <path d={d} fill="none" stroke="#39e875" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Crisp HTML vertical guide + perfectly round glowing dot (never squashed!) */}
        {hovered !== null && (
          <>
            <div
              style={{
                position: "absolute",
                left: `${activeX}%`,
                top: `${activeY}%`,
                bottom: 0,
                width: 1,
                borderLeft: "1px dashed rgba(57,232,117,0.45)",
                pointerEvents: "none",
                transition: "left .24s cubic-bezier(.4,0,.2,1), top .24s cubic-bezier(.4,0,.2,1)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: `${activeX}%`,
                top: `${activeY}%`,
                width: 11,
                height: 11,
                borderRadius: "50%",
                background: "#39e875",
                border: "2px solid #040705",
                boxShadow: "0 0 0 5px rgba(57,232,117,0.22), 0 0 14px rgba(57,232,117,0.55)",
                transform: "translate(-50%, -50%)",
                pointerEvents: "none",
                transition: "left .24s cubic-bezier(.4,0,.2,1), top .24s cubic-bezier(.4,0,.2,1)",
              }}
            />
          </>
        )}

        {/* Invisible hover columns across the chart */}
        <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 2 }}>
          {safeVals.map((_, i) => (
            <div
              key={i}
              style={{ flex: 1, cursor: "pointer" }}
              onMouseEnter={() => setHovered(i)}
              onClick={() => setHovered(i)}
            />
          ))}
        </div>
      </div>

      {labels && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 6 }}>
          {labels.map((l, i) => (
            <span
              key={l}
              onMouseEnter={() => setHovered(i)}
              style={{
                cursor: "pointer",
                color: hovered === i ? "var(--neon)" : "var(--muted)",
                fontWeight: hovered === i ? 700 : 400,
                transition: "color .22s ease",
              }}
            >
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Half-circle Emerald Gauge ----------
export function Gauge({ percent = 0, leftLabel, rightLabel }) {
  const p = Math.max(0, Math.min(100, percent));
  const angle = Math.PI * (1 - p / 100);
  const x = 110 + 80 * Math.cos(angle);
  const y = 115 - 80 * Math.sin(angle);
  return (
    <svg width="100%" viewBox="0 0 220 135" style={{ maxWidth: 250, display: "block", margin: "0 auto" }}>
      <defs>
        <linearGradient id="emeraldGaugeGrad" x1="0" x2="1">
          <stop offset="0" stopColor="#1f6b3d" />
          <stop offset="60%" stopColor="#39e875" />
          <stop offset="100%" stopColor="#b9d96a" />
        </linearGradient>
      </defs>
      <path d="M30 115 A80 80 0 0 1 190 115" fill="none" stroke="var(--surface-3)" strokeWidth="24" strokeLinecap="round" />
      {p > 0 && <path d={`M30 115 A80 80 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke="url(#emeraldGaugeGrad)" strokeWidth="24" strokeLinecap="round" />}
      <circle cx="110" cy="112" r="31" fill="var(--surface-2)" stroke="rgba(57,232,117,.4)" strokeWidth="2" />
      <text x="110" y="118" textAnchor="middle" fill="var(--text)" fontSize="17" fontWeight="700">{p}%</text>
      <text x="14" y="133" fill="var(--muted)" fontSize="11">{leftLabel}</text>
      <text x="206" y="133" textAnchor="end" fill="var(--muted)" fontSize="11">{rightLabel}</text>
    </svg>
  );
}
