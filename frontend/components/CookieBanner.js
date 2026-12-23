"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "devspace_cookie_consent";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [preferences, setPreferences] = useState(true); // UI preferences like theme

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  const save = (choice) => {
    try {
      localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({
          necessary: true, // Always enabled for login/security
          preferences: choice.preferences,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }
    setVisible(false);
    setCustomizing(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <div className="cookie-inner">
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Cookie &amp; Storage Preferences</div>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
            DevSpace uses necessary browser storage for authentication and security. Optional preference storage remembers
            your dark/light theme. No third-party tracking or advertising cookies are used. Read our{" "}
            <Link href="/privacy" style={{ color: "var(--accent-light)", textDecoration: "underline" }}>Privacy Policy</Link>.
          </p>

          {customizing && (
            <div className="cookie-options">
              <div className="cookie-opt">
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>Necessary storage</div>
                  <div className="muted" style={{ fontSize: 12 }}>Required for login session and basic security.</div>
                </div>
                <span className="badge green">Always On</span>
              </div>
              <div className="cookie-opt">
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>Preference storage</div>
                  <div className="muted" style={{ fontSize: 12 }}>Remembers your selected theme (dark/light) in this browser.</div>
                </div>
                <button
                  type="button"
                  className={`switch ${preferences ? "on" : ""}`}
                  onClick={() => setPreferences(!preferences)}
                  role="switch"
                  aria-checked={preferences}
                  aria-label="Toggle preference storage"
                />
              </div>
            </div>
          )}
        </div>

        <div className="cookie-actions">
          {customizing ? (
            <button className="btn btn-primary btn-sm" onClick={() => save({ preferences })}>Save Preferences</button>
          ) : (
            <button className="btn btn-outline btn-sm" onClick={() => setCustomizing(true)}>Customize</button>
          )}
          <button className="btn btn-outline btn-sm" onClick={() => save({ preferences: false })}>Reject Optional</button>
          <button className="btn btn-primary btn-sm" onClick={() => save({ preferences: true })}>Accept All</button>
        </div>
      </div>
    </div>
  );
}
