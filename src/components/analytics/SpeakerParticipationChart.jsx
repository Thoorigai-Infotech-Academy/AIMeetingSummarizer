import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import GlassCard from "@/components/common/GlassCard";

export default function SpeakerParticipationChart({ data = [] }) {
  return (
    <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.85rem", minHeight: 300 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>Speaker Participation (%)</h2>
        <p style={{ margin: "0.15rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Speaking share detected by diarization
        </p>
      </div>

      <div style={{ width: "100%", height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,156,224,0.12)" />
            <XAxis dataKey="speaker" stroke="#9aa5c4" fontSize={12} />
            <YAxis stroke="#9aa5c4" fontSize={12} />
            <Tooltip
              contentStyle={{
                background: "#12192e",
                border: "1px solid rgba(139,156,224,0.28)",
                borderRadius: 12,
                color: "#eef2ff",
              }}
            />
            <Bar dataKey="share" name="Participation %" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
