import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GlassCard from "@/components/common/GlassCard";

export default function ActivityChart({ data = [], title = "Meeting Activity & Hours" }) {
  return (
    <GlassCard style={{ display: "flex", flexDirection: "column", gap: "0.85rem", minHeight: 300 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>{title}</h2>
        <p style={{ margin: "0.15rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Sessions and tracked hours across period
        </p>
      </div>

      <div style={{ width: "100%", height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="mmMeetingsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#5b6cff" stopOpacity={0.55} />
                <stop offset="95%" stopColor="#5b6cff" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="mmHoursGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,156,224,0.12)" />
            <XAxis dataKey="label" stroke="#9aa5c4" fontSize={12} />
            <YAxis stroke="#9aa5c4" fontSize={12} />
            <Tooltip
              contentStyle={{
                background: "#12192e",
                border: "1px solid rgba(139,156,224,0.28)",
                borderRadius: 12,
                color: "#eef2ff",
              }}
            />
            <Area type="monotone" dataKey="meetings" name="Meetings" stroke="#5b6cff" fill="url(#mmMeetingsGrad)" strokeWidth={2.2} />
            <Area type="monotone" dataKey="hours" name="Hours" stroke="#8b5cf6" fill="url(#mmHoursGrad)" strokeWidth={2.2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
