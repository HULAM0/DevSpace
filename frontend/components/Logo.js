import Link from "next/link";

// Reference-matched DevSpace brand mark: thick neon emerald "</>"
export function LogoMark({ size = 22 }) {
  return (
    <svg
      width={Math.round(size * 1.35)}
      height={size}
      viewBox="0 0 36 26"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 0 8px rgba(57, 232, 117, 0.45))" }}
    >
      <path d="M11 6L3.5 13L11 20" stroke="#39E875" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25 6L32.5 13L25 20" stroke="#39E875" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.8 3.5L15.2 22.5" stroke="#5BF08E" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ href = "/", size = 22, fontSize = 20 }) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 9,
        fontSize,
        fontWeight: 700,
        letterSpacing: "-0.3px",
      }}
    >
      <LogoMark size={size} />
      <span>
        Dev<span style={{ color: "var(--neon)" }}>Space</span>
      </span>
    </Link>
  );
}
