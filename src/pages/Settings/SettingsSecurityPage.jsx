import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, LogOut, ShieldCheck } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import { authService } from "@/services/authService";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function SettingsSecurityPage() {
  const { logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [privateByDefault, setPrivateByDefault] = useState(true);
  const [micPermissionGranted, setMicPermissionGranted] = useState(false);
  const [updatingPwd, setUpdatingPwd] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      addToast("Passwords must match and be at least 6 characters.", "error");
      return;
    }
    setUpdatingPwd(true);
    try {
      await authService.updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      addToast("Password updated successfully", "success");
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setUpdatingPwd(false);
    }
  };

  const handleRequestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermissionGranted(true);
      addToast("Microphone permission granted", "success");
    } catch {
      addToast("Microphone permission denied or unavailable", "error");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 800 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>Settings & Security</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Password security, meeting privacy defaults, audio permissions, and session controls.
        </p>
      </div>

      <GlassCard>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
          <Lock size={18} style={{ color: "var(--mm-400)" }} />
          <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Change Password</h2>
        </div>

        <form onSubmit={handlePasswordChange} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem", alignItems: "end" }}>
          <label style={{ display: "grid", gap: 4, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            <span>New Password</span>
            <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mm-input" />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            <span>Confirm Password</span>
            <input type="password" required minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mm-input" />
          </label>
          <MagneticButton type="submit" variant="primary" disabled={updatingPwd}>
            <span>{updatingPwd ? "Updating..." : "Update Password"}</span>
          </MagneticButton>
        </form>
      </GlassCard>

      <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ShieldCheck size={18} style={{ color: "var(--mm-accent-violet)" }} />
          <h2 style={{ margin: 0, fontSize: "1.05rem" }}>Privacy & Storage Permissions</h2>
        </div>

        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", fontSize: "0.88rem", cursor: "pointer" }}>
          <span>Mark newly recorded meetings as private by default</span>
          <input type="checkbox" checked={privateByDefault} onChange={(e) => setPrivateByDefault(e.target.checked)} />
        </label>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Browser Microphone Permission: <strong>{micPermissionGranted ? "Granted" : "Not verified"}</strong>
          </span>
          <button type="button" onClick={handleRequestMicPermission} className="mm-btn-ghost" style={{ height: 36, fontSize: "0.82rem" }}>
            Check Microphone Access
          </button>
        </div>

        <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
          All AI summarization, diarization, and secret API keys remain strictly on your backend; never place private keys in frontend environment variables.
        </p>

        <div style={{ paddingTop: "0.5rem", borderTop: "1px solid var(--border-subtle)" }}>
          <button type="button" onClick={handleLogout} className="mm-btn-ghost" style={{ color: "#fca5a5" }}>
            <LogOut size={15} />
            <span>Sign Out of Workspace</span>
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
