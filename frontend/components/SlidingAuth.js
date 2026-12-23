"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import Logo from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";

function validateRegister(f) {
  const e = {};
  if (!f.name.trim()) e.name = "Full name is required";
  if (!/^[a-zA-Z0-9._]{3,30}$/.test(f.username)) e.username = "3-30 chars: letters, numbers, . and _";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Please enter a valid email";
  if (f.password.length < 8) e.password = "At least 8 characters";
  if (f.confirmPassword !== f.password) e.confirmPassword = "Passwords do not match";
  if (!f.acceptedTerms) e.acceptedTerms = "You must accept the Terms and Privacy Policy";
  return e;
}

// Sliding split-screen auth (Dark Emerald theme only).
// Clicking "Create Account" slides the brand panel right to show Register.
// Clicking "Log in" slides the brand panel left to show Sign In.
export default function SlidingAuth({ initialMode = "login" }) {
  const { user, loading: authLoading, login, register } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);

  // Login state
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [loginErrors, setLoginErrors] = useState({});
  const [loginServerError, setLoginServerError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
  const [regForm, setRegForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  });
  const [regErrors, setRegErrors] = useState({});
  const [regServerError, setRegServerError] = useState("");
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) router.replace("/dashboard");
  }, [authLoading, user, router]);

  const switchMode = (next) => {
    setMode(next);
    setLoginServerError("");
    setRegServerError("");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", next === "register" ? "/register" : "/login");
    }
  };

  const setReg = (key) => (e) => {
    setRegForm({ ...regForm, [key]: e.target.value });
    setRegErrors({ ...regErrors, [key]: undefined });
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    const found = {};
    if (!loginForm.email.trim()) found.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(loginForm.email)) found.email = "Please enter a valid email";
    if (!loginForm.password) found.password = "Password is required";
    setLoginErrors(found);
    if (Object.keys(found).length) return;

    setLoginLoading(true);
    setLoginServerError("");
    try {
      await login(loginForm.email, loginForm.password, remember);
    } catch (err) {
      setLoginServerError(errorMessage(err));
      setLoginLoading(false);
    }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    const found = validateRegister(regForm);
    setRegErrors(found);
    if (Object.keys(found).length) return;

    setRegLoading(true);
    setRegServerError("");
    try {
      await register(regForm);
    } catch (err) {
      setRegServerError(errorMessage(err));
      setRegLoading(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <div className="auth">
      <div className="auth-bg-wave" aria-hidden="true" />

      <div className={`sliding-auth ${isRegister ? "is-register" : ""}`}>
        {/* LEFT HALF: Create Account Form (clean, spacious 2-column layout) */}
        <div className="sliding-pane sliding-register-pane">
          <div className="mobile-auth-logo"><Logo fontSize={20} size={18} /></div>
          <form className="sliding-form" style={{ maxWidth: 420, gap: 15 }} onSubmit={submitRegister} noValidate>
            <div style={{ textAlign: "center", marginBottom: 2 }}>
              <h1 style={{ fontSize: 27, fontWeight: 700, letterSpacing: "-0.4px", color: "#f2f4f0" }}>
                Create Account
              </h1>
              <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>Start organizing your development work for free</p>
            </div>

            {regServerError && <div className="alert error">{regServerError}</div>}

            <div className="auth-reg-row">
              <div className="field" style={{ gap: 5 }}>
                <label style={{ fontSize: 12.5 }}>Full Name</label>
                <div className="input-icon">
                  <Icon name="user" size={15} />
                  <input
                    type="text"
                    className={`input ${regErrors.name ? "invalid" : ""}`}
                    style={{ height: 42, fontSize: 13.5 }}
                    placeholder="Alex Carter"
                    autoComplete="name"
                    value={regForm.name}
                    onChange={setReg("name")}
                  />
                </div>
                {regErrors.name && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.name}</span>}
              </div>

              <div className="field" style={{ gap: 5 }}>
                <label style={{ fontSize: 12.5 }}>Username</label>
                <div className="input-icon">
                  <Icon name="code" size={15} />
                  <input
                    type="text"
                    className={`input ${regErrors.username ? "invalid" : ""}`}
                    style={{ height: 42, fontSize: 13.5 }}
                    placeholder="alex.dev"
                    autoComplete="username"
                    value={regForm.username}
                    onChange={setReg("username")}
                  />
                </div>
                {regErrors.username && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.username}</span>}
              </div>
            </div>

            <div className="field" style={{ gap: 5 }}>
              <label style={{ fontSize: 12.5 }}>Email Address</label>
              <div className="input-icon">
                <Icon name="mail" size={15} />
                <input
                  type="email"
                  className={`input ${regErrors.email ? "invalid" : ""}`}
                  style={{ height: 42, fontSize: 13.5 }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={regForm.email}
                  onChange={setReg("email")}
                />
              </div>
              {regErrors.email && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.email}</span>}
            </div>

            <div className="auth-reg-row">
              <div className="field" style={{ gap: 5 }}>
                <label style={{ fontSize: 12.5 }}>Password</label>
                <div className="input-icon">
                  <Icon name="lock" size={15} />
                  <input
                    type={showRegPass ? "text" : "password"}
                    className={`input ${regErrors.password ? "invalid" : ""}`}
                    style={{ height: 42, fontSize: 13.5, paddingRight: 38 }}
                    placeholder="At least 8 chars"
                    autoComplete="new-password"
                    value={regForm.password}
                    onChange={setReg("password")}
                  />
                  {regForm.password.length > 0 && (
                    <button
                      type="button"
                      className="toggle-eye"
                      onClick={() => setShowRegPass(!showRegPass)}
                      aria-label={showRegPass ? "Hide password" : "Show password"}
                    >
                      <Icon name={showRegPass ? "eyeOff" : "eye"} size={16} />
                    </button>
                  )}
                </div>
                {regErrors.password && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.password}</span>}
              </div>

              <div className="field" style={{ gap: 5 }}>
                <label style={{ fontSize: 12.5 }}>Confirm Password</label>
                <div className="input-icon">
                  <Icon name="lock" size={15} />
                  <input
                    type={showRegConfirm ? "text" : "password"}
                    className={`input ${regErrors.confirmPassword ? "invalid" : ""}`}
                    style={{ height: 42, fontSize: 13.5, paddingRight: 38 }}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    value={regForm.confirmPassword}
                    onChange={setReg("confirmPassword")}
                  />
                  {regForm.confirmPassword.length > 0 && (
                    <button
                      type="button"
                      className="toggle-eye"
                      onClick={() => setShowRegConfirm(!showRegConfirm)}
                      aria-label={showRegConfirm ? "Hide password" : "Show password"}
                    >
                      <Icon name={showRegConfirm ? "eyeOff" : "eye"} size={16} />
                    </button>
                  )}
                </div>
                {regErrors.confirmPassword && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.confirmPassword}</span>}
              </div>
            </div>

            <div className="field" style={{ gap: 4 }}>
              <label style={{ display: "flex", gap: 9, alignItems: "center", cursor: "pointer", fontWeight: 400, fontSize: 12.5 }}>
                <input
                  type="checkbox"
                  checked={regForm.acceptedTerms}
                  onChange={(e) => {
                    setRegForm({ ...regForm, acceptedTerms: e.target.checked });
                    setRegErrors({ ...regErrors, acceptedTerms: undefined });
                  }}
                  style={{ accentColor: "#39e875", width: 15, height: 15, flexShrink: 0 }}
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" target="_blank" style={{ color: "var(--neon)", fontWeight: 600 }}>Terms &amp; Conditions</Link>{" "}
                  and{" "}
                  <Link href="/privacy" target="_blank" style={{ color: "var(--neon)", fontWeight: 600 }}>Privacy Policy</Link>.
                </span>
              </label>
              {regErrors.acceptedTerms && <span className="error-text" style={{ fontSize: 11 }}>{regErrors.acceptedTerms}</span>}
            </div>

            <button className="btn sliding-signin-btn" style={{ height: 46 }} disabled={regLoading}>
              {regLoading ? "Creating account..." : <>Create Account <Icon name="arrow" size={16} /></>}
            </button>

            <p className="muted" style={{ textAlign: "center", fontSize: 13 }}>
              Already have an account?{" "}
              <button type="button" onClick={() => switchMode("login")} style={{ color: "var(--neon)", fontWeight: 600 }}>
                Log in
              </button>
            </p>
          </form>
        </div>

        {/* RIGHT HALF: Sign In Form */}
        <div className="sliding-pane sliding-login-pane">
          <div className="mobile-auth-logo"><Logo fontSize={20} size={18} /></div>
          <form className="sliding-form" onSubmit={submitLogin} noValidate>
            <div style={{ textAlign: "center", marginBottom: 6 }}>
              <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.5px", color: "#f2f4f0" }}>
                Login
              </h1>
              <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>Sign in to continue to your workspace</p>
            </div>

            {loginServerError && <div className="alert error">{loginServerError}</div>}

            <div className="field">
              <div className="input-icon">
                <Icon name="mail" size={16} />
                <input
                  type="email"
                  className={`input ${loginErrors.email ? "invalid" : ""}`}
                  style={{ height: 48 }}
                  placeholder="Email Address"
                  value={loginForm.email}
                  onChange={(e) => {
                    setLoginForm({ ...loginForm, email: e.target.value });
                    setLoginErrors({ ...loginErrors, email: undefined });
                  }}
                  autoComplete="email"
                />
              </div>
              {loginErrors.email && <span className="error-text">{loginErrors.email}</span>}
            </div>

            <div className="field">
              <div className="input-icon">
                <Icon name="lock" size={16} />
                <input
                  type={showPass ? "text" : "password"}
                  className={`input ${loginErrors.password ? "invalid" : ""}`}
                  style={{ height: 48, paddingRight: 42 }}
                  placeholder="Password"
                  value={loginForm.password}
                  onChange={(e) => {
                    setLoginForm({ ...loginForm, password: e.target.value });
                    setLoginErrors({ ...loginErrors, password: undefined });
                  }}
                  autoComplete="current-password"
                />
                {loginForm.password.length > 0 && (
                  <button
                    type="button"
                    className="toggle-eye"
                    onClick={() => setShowPass(!showPass)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    <Icon name={showPass ? "eyeOff" : "eye"} size={16} />
                  </button>
                )}
              </div>
              {loginErrors.password && <span className="error-text">{loginErrors.password}</span>}
            </div>

            <div style={{ display: "flex", alignItems: "center", fontSize: 13 }}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  style={{ accentColor: "#39e875", width: 16, height: 16 }}
                />
                Remember me
              </label>
              <Link href="/forgot-password" style={{ marginLeft: "auto", color: "var(--neon)", textDecoration: "underline" }}>
                Forgot password?
              </Link>
            </div>

            <button className="btn sliding-signin-btn" disabled={loginLoading}>
              {loginLoading ? "Signing in..." : <>Sign In <Icon name="arrow" size={17} /></>}
            </button>

            <p className="muted" style={{ textAlign: "center", fontSize: 13.5, marginTop: 8 }}>
              Don&apos;t have an account?{" "}
              <button type="button" onClick={() => switchMode("register")} style={{ color: "var(--neon)", fontWeight: 600 }}>
                Create Account
              </button>
            </p>
          </form>
        </div>

        {/* SLIDING OVERLAY PANEL (3rd reference image) */}
        <div className="sliding-overlay" aria-hidden="true">
          <img src="/auth-brand-panel.jpg" alt="DevSpace — Build. Manage. Innovate." className="sliding-overlay-img" />
          <div className="sliding-overlay-shade" />
          <div className="sliding-overlay-copy">© 2026 Hulaxis</div>
        </div>
      </div>
    </div>
  );
}
