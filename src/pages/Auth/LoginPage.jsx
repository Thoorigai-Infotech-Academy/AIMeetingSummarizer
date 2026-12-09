import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, FileText, Github, Lock, Mail, User } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import ErrorBanner from "@/components/common/ErrorBanner";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

function GoogleIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-9.37z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.26v3.1C3.23 21.31 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28c-.24-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.62H1.26A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.26 5.38l4.02-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.69 1.26 6.62l4.02 3.1c.95-2.85 3.6-4.97 6.72-4.97z"
      />
    </svg>
  );
}

const iconStyle = {
  position: "absolute",
  left: 12,
  top: "50%",
  transform: "translateY(-50%)",
  color: "var(--text-muted)",
  pointerEvents: "none",
};

const oauthBtnStyle = (disabled) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.6rem",
  width: "100%",
  boxSizing: "border-box",
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.65 : 1,
  fontWeight: 500,
  fontSize: "0.88rem",
  padding: "0.68rem 1rem",
  transition: "opacity 0.18s ease, border-color 0.18s ease, background 0.18s ease",
});

export default function RegisterPage() {
  const { register, loginWithProvider } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthProvider, setOauthProvider] = useState(null); // "google" | "github" | null
  const [error, setError] = useState(null);

  const redirectTo = location.state?.from?.pathname || "/dashboard";
  const isBusy = submitting || Boolean(oauthProvider);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setError("Please fill in your full name, work email, and password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await register(trimmedName, trimmedEmail, password);
      addToast("Account created successfully", "success");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || "Failed to create account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuthLogin = async (provider) => {
    setError(null);
    setOauthProvider(provider);
    try {
      if (typeof loginWithProvider !== "function") {
        throw new Error(`OAuth login for "${provider}" is not configured in AuthContext.`);
      }
      await loginWithProvider(provider);
      const label = provider === "google" ? "Google" : "GitHub";
      addToast(`Signed in with ${label}`, "success");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.message || `Unable to continue with ${provider}.`);
    } finally {
      setOauthProvider(null);
    }
  };

  return (
    <div
      className="mm-ambient-bg"
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: "1.5rem",
      }}
    >
      <GlassCard
        style={{
          width: "100%",
          maxWidth: 440,
          padding: "2.1rem",
          borderRadius: 20,
        }}
      >
        {/* Header */}
        <header style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.35rem" }}>
          <div
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              flexShrink: 0,
              background: "linear-gradient(135deg, var(--mm-accent), var(--mm-accent-violet))",
              display: "grid",
              placeItems: "center",
              boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25)",
            }}
          >
            <FileText size={19} color="#fff" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.3rem", fontWeight: 650, letterSpacing: "-0.015em" }}>
              Create your MeetMind AI account
            </h1>
            <p style={{ margin: "0.18rem 0 0", fontSize: "0.83rem", color: "var(--text-secondary)" }}>
              Summarize meetings and track action items effortlessly
            </p>
          </div>
        </header>

        {/* Error Banner */}
        {error ? (
          <div role="alert" style={{ marginBottom: "1.1rem" }}>
            <ErrorBanner
              title="Registration Failed"
              message={error}
              onDismiss={() => setError(null)}
            />
          </div>
        ) : null}

        {/* Registration Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isBusy}
          style={{ display: "grid", gap: "1rem" }}
        >
          <label style={{ display: "grid", gap: "0.38rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span style={{ fontWeight: 500 }}>Full Name</span>
            <div style={{ position: "relative" }}>
              <User size={16} style={iconStyle} aria-hidden="true" />
              <input
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="mm-input"
                style={{ width: "100%", boxSizing: "border-box", paddingLeft: "2.35rem" }}
                disabled={isBusy}
              />
            </div>
          </label>

          <label style={{ display: "grid", gap: "0.38rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span style={{ fontWeight: 500 }}>Work Email</span>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={iconStyle} aria-hidden="true" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mm-input"
                style={{ width: "100%", boxSizing: "border-box", paddingLeft: "2.35rem" }}
                disabled={isBusy}
              />
            </div>
          </label>

          <label style={{ display: "grid", gap: "0.38rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span style={{ fontWeight: 500 }}>Password</span>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={iconStyle} aria-hidden="true" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mm-input"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  paddingLeft: "2.35rem",
                  paddingRight: "2.5rem",
                }}
                disabled={isBusy}
              />
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  padding: 4,
                  display: "grid",
                  placeItems: "center",
                  color: "var(--text-muted)",
                  cursor: isBusy ? "not-allowed" : "pointer",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <MagneticButton
            type="submit"
            variant="primary"
            disabled={isBusy}
            style={{ width: "100%", marginTop: "0.2rem" }}
          >
            <span>{submitting ? "Creating account..." : "Create Account"}</span>
          </MagneticButton>
        </form>

        {/* Divider */}
        <div
          role="separator"
          aria-orientation="horizontal"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            margin: "1.25rem 0",
            color: "var(--text-muted)",
            fontSize: "0.75rem",
            letterSpacing: "0.06em",
          }}
        >
          <span style={{ flex: 1, height: 1, background: "rgba(255, 255, 255, 0.12)" }} />
          <span>OR CONTINUE WITH</span>
          <span style={{ flex: 1, height: 1, background: "rgba(255, 255, 255, 0.12)" }} />
        </div>

        {/* Google & GitHub OAuth Buttons */}
        <div style={{ display: "grid", gap: "0.65rem" }}>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleOAuthLogin("google")}
            className="mm-input"
            style={oauthBtnStyle(isBusy)}
          >
            <GoogleIcon size={17} />
            <span>{oauthProvider === "google" ? "Connecting to Google..." : "Continue with Google"}</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleOAuthLogin("github")}
            className="mm-input"
            style={oauthBtnStyle(isBusy)}
          >
            <Github size={17} aria-hidden="true" />
            <span>{oauthProvider === "github" ? "Connecting to GitHub..." : "Continue with GitHub"}</span>
          </button>
        </div>

        {/* Footer */}
        <p
          style={{
            margin: "1.35rem 0 0",
            textAlign: "center",
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
          }}
        >
          Already have an account?{" "}
          <Link
            to="/login"
            state={{ from: location.state?.from }}
            style={{ color: "var(--mm-400)", fontWeight: 600, textDecoration: "none" }}
          >
            Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}