"use client";
import { useState } from "react";

const PINS = [
  { id: 0, x: 116, y: 87, region: "North America", count: 8, project: "DevSpace Cloud API" },
  { id: 1, x: 152, y: 80, region: "East Coast", count: 5, project: "Kanban Sync Engine" },
  { id: 2, x: 173, y: 167, region: "South America", count: 4, project: "Mobile Analytics" },
  { id: 3, x: 274, y: 73, region: "Europe", count: 24, project: "Core Dashboard UI" },
  { id: 4, x: 303, y: 145, region: "Middle East & Africa", count: 9, project: "Bug Tracker v2" },
  { id: 5, x: 404, y: 95, region: "South Asia", count: 14, project: "Auth & RBAC Layer" },
  { id: 6, x: 455, y: 181, region: "Asia-Pacific", count: 6, project: "Realtime Alerts" },
];

const PEOPLE = [
  { id: 0, ini: "AC", color: "#39e875", name: "Alex Carter", act: "Completed a task in DevSpace App", pinId: 3, time: "2m ago" },
  { id: 1, ini: "ML", color: "#67ec94", name: "Marla Loyez", act: "Reported a new critical bug", pinId: 0, time: "14m ago" },
  { id: 2, ini: "DC", color: "#8db25f", name: "David Chen", act: "Created project E-Commerce Store", pinId: 5, time: "1h ago" },
  { id: 3, ini: "AR", color: "#b9d96a", name: "Aisha Rahman", act: "Uploaded API documentation", pinId: 4, time: "3h ago" },
];

export default function LandingInteractive() {
  const [activePin, setActivePin] = useState(3);
  const [activePerson, setActivePerson] = useState(0);

  const pin = PINS.find((p) => p.id === activePin) || PINS[3];
  const boxX = Math.min(390, Math.max(12, pin.x - 59));
  const boxY = pin.y > 140 ? pin.y - 68 : pin.y + 18;

  return (
    <div className="lp-overview-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30, marginTop: 62 }}>
      {/* Interactive Activity Feed */}
      <div className="lp-panel">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{ fontSize: 19, fontWeight: 600 }}>Activity Feed</div>
          <span style={{ fontSize: 11.5, color: "#39e875", background: "rgba(57,232,117,0.12)", border: "1px solid rgba(57,232,117,0.28)", padding: "3px 10px", borderRadius: 20 }}>
            Click to inspect
          </span>
        </div>
        {PEOPLE.map((person) => {
          const isOn = activePerson === person.id;
          return (
            <div
              key={person.id}
              className={`lp-person ${isOn ? "active" : ""}`}
              style={{
                transition: "background .28s cubic-bezier(.4,0,.2,1), border-color .28s cubic-bezier(.4,0,.2,1), transform .25s ease",
                transform: isOn ? "translateX(4px)" : "translateX(0)",
              }}
              onClick={() => {
                setActivePerson(person.id);
                setActivePin(person.pinId);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  setActivePerson(person.id);
                  setActivePin(person.pinId);
                }
              }}
            >
              <span
                className="lp-person-avatar"
                style={{
                  background: person.color,
                  color: "#04140a",
                  borderColor: isOn ? "#fff" : "#1f6b3d",
                  boxShadow: isOn ? "0 0 14px rgba(57,232,117,0.4)" : "none",
                  transition: "border-color .25s ease, box-shadow .25s ease",
                }}
              >
                {person.ini}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 16.5, fontWeight: 600 }}>{person.name}</div>
                <div style={{ fontSize: 13.5, color: "#aeb8af", marginTop: 2 }}>{person.act}</div>
              </div>
              <span style={{ fontSize: 11.5, color: isOn ? "#39e875" : "#8e9c90", transition: "color .25s ease" }}>
                {person.time}
              </span>
            </div>
          );
        })}
      </div>

      {/* Interactive Map with smooth pin & tooltip transitions (no zoom buttons) */}
      <div className="lp-panel" style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 19, fontWeight: 600 }}>Map with team pins</div>
          <span style={{ fontSize: 12, color: "#39e875", fontWeight: 600, transition: "opacity .25s ease" }}>
            {pin.region}
          </span>
        </div>

        <div style={{ position: "relative", marginTop: 14, overflow: "hidden", borderRadius: 10 }}>
          <svg viewBox="0 0 520 260" width="100%">
            <image href="/world-map.svg" x="0" y="0" width="520" height="250" />
            {PINS.map((p) => {
              const selected = p.id === activePin;
              return (
                <g
                  key={p.id}
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setActivePin(p.id)}
                  onClick={() => setActivePin(p.id)}
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={selected ? "15" : "0"}
                    fill="rgba(57,232,117,0.24)"
                    style={{ transition: "r .28s cubic-bezier(.4,0,.2,1), opacity .28s ease", opacity: selected ? 1 : 0 }}
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={selected ? "8" : "6.5"}
                    fill={selected ? "#39e875" : "#f2f4f0"}
                    style={{ transition: "r .24s ease, fill .24s ease" }}
                  />
                  <circle cx={p.x} cy={p.y} r="3.2" fill="#04140a" />
                </g>
              );
            })}

            {/* Smoothly sliding info tooltip */}
            <g
              style={{
                transform: `translate(${boxX}px, ${boxY}px)`,
                transition: "transform .34s cubic-bezier(.4,0,.2,1)",
                pointerEvents: "none",
              }}
            >
              <rect
                x="0"
                y="0"
                width="124"
                height="52"
                rx="9"
                fill="#0b2b18"
                stroke="#39e875"
                strokeWidth="1.2"
                style={{ filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.45))" }}
              />
              <text x="62" y="21" textAnchor="middle" fill="#39e875" fontSize="13.5" fontWeight="700">
                {pin.count} Developers
              </text>
              <text x="62" y="38" textAnchor="middle" fill="#c9d2ca" fontSize="10.2">
                {pin.project}
              </text>
            </g>
          </svg>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 12, fontSize: 13.5, color: "#aeb8af" }}>
          <span>Active region: <b style={{ color: "#f2f4f0" }}>{pin.region}</b></span>
          <span style={{ color: "#39e875", fontWeight: 600 }}>{pin.count} active devs</span>
        </div>
      </div>
    </div>
  );
}
