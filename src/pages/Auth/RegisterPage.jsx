import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Lock, Mail, UserRound } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import ErrorBanner from "@/components/common/ErrorBanner";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError("Please provide your name, a valid email, and a password (min 6 characters).");
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      addToast("Account created successfully", "success");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mm-ambient-bg" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <GlassCard style={{ width: "100%", maxWidth: 440, padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", marginBottom: "1.25rem" }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              background: "linear-gradient(135deg, var(--mm-accent), var(--mm-accent-violet))",
              display: "grid",
              placeItems: "center",
            }}
          >
            <FileText size={19} color="#fff" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.35rem" }}>Create Workspace Account</h1>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
              Start capturing and summarizing meetings
            </p>
          </div>
        </div>

        {error ? (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner title="Registration Error" message={error} />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
          <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>Full Name</span>
            <div style={{ position: "relative" }}>
              <UserRound size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="mm-input"
                style={{ paddingLeft: "2.35rem" }}
              />
            </div>
          </label>

          <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>Work Email</span>
            <div style={{ position: "relative" }}>
              <Mail size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mm-input"
                style={{ paddingLeft: "2.35rem" }}
              />
            </div>
          </label>

          <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>Password</span>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mm-input"
                style={{ paddingLeft: "2.35rem" }}
              />
            </div>
          </label>

          <MagneticButton type="submit" variant="primary" disabled={submitting} style={{ width: "100%", marginTop: "0.25rem" }}>
            <span>{submitting ? "Creating account..." : "Create Account"}</span>
          </MagneticButton>
        </form>

        <p style={{ margin: "1.25rem 0 0", textAlign: "center", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--mm-400)", fontWeight: 600, textDecoration: "none" }}>
            Sign in
          </Link>
        </p>
      </GlassCard>
    </div>
  );
}
