import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import ErrorBanner from "@/components/common/ErrorBanner";
import { authService } from "@/services/authService";
import { useToast } from "@/context/ToastContext";

export default function ForgotPasswordPage() {
  const { addToast } = useToast();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Please enter your account email.");
      return;
    }

    setSubmitting(true);
    try {
      await authService.requestPasswordReset(email.trim());
      setSent(true);
      addToast("Password reset instructions sent", "success");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mm-ambient-bg" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <GlassCard style={{ width: "100%", maxWidth: 420, padding: "2rem" }}>
        <h1 style={{ margin: "0 0 0.35rem", fontSize: "1.35rem" }}>Reset Password</h1>
        <p style={{ margin: "0 0 1.25rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          Enter your email to receive password recovery instructions.
        </p>

        {error ? (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner title="Reset Request Failed" message={error} />
          </div>
        ) : null}

        {sent ? (
          <div
            style={{
              padding: "0.9rem 1rem",
              borderRadius: "var(--radius-sm)",
              background: "var(--status-success-bg)",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              color: "#bbf7d0",
              fontSize: "0.86rem",
              marginBottom: "1rem",
            }}
          >
            If an account matches <strong>{email}</strong>, a reset link has been dispatched.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1rem" }}>
          <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>Account Email</span>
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

          <MagneticButton type="submit" variant="primary" disabled={submitting} style={{ width: "100%" }}>
            <span>{submitting ? "Sending..." : "Send Reset Link"}</span>
          </MagneticButton>
        </form>

        <div style={{ marginTop: "1.25rem", textAlign: "center" }}>
          <Link to="/login" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.85rem", color: "var(--mm-400)", textDecoration: "none" }}>
            <ArrowLeft size={14} />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </GlassCard>
    </div>
  );
}
