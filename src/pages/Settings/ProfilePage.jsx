import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import GlassCard from "@/components/common/GlassCard";
import MagneticButton from "@/components/common/MagneticButton";
import Avatar from "@/components/common/Avatar";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/authService";
import { useToast } from "@/context/ToastContext";

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [role, setRole] = useState(user?.role || "Product & AI Lead");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      if (user.role) setRole(user.role);
      if (user.bio) setBio(user.bio);
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authService.updateProfile({ name, role, bio });
      setUser?.((prev) => ({ ...(prev || {}), ...updated, name }));
      addToast("Profile updated", "success");
    } catch (err) {
      addToast(`Profile update failed: ${err.message}`, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 760 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.65rem", letterSpacing: "-0.03em" }}>User Profile</h1>
        <p style={{ margin: "0.2rem 0 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
          Manage your personal workspace profile details.
        </p>
      </div>

      <GlassCard>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
          <Avatar name={name || "MeetMind User"} size={64} />
          <div>
            <h2 style={{ margin: 0, fontSize: "1.15rem" }}>{name || "MeetMind User"}</h2>
            <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "var(--text-secondary)" }}>{email || "No email set"}</p>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: "grid", gap: "1rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
            <label style={{ display: "grid", gap: 5, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              <span>Full Name</span>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mm-input" />
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              <span>Role</span>
              <input type="text" value={role} onChange={(e) => setRole(e.target.value)} className="mm-input" />
            </label>
          </div>

          <label style={{ display: "grid", gap: 5, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            <span>Bio</span>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="mm-input mm-textarea" />
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <MagneticButton type="submit" variant="primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? "Saving..." : "Save Profile"}</span>
            </MagneticButton>
          </div>
        </form>
      </GlassCard>
    </div>
  );
}
