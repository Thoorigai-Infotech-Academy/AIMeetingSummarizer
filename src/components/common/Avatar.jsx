import { getInitials } from "@/utils/formatters";

const PALETTE = [
  "linear-gradient(135deg, #5b6cff, #8b5cf6)",
  "linear-gradient(135deg, #2563eb, #06b6d4)",
  "linear-gradient(135deg, #7c3aed, #ec4899)",
  "linear-gradient(135deg, #0d9488, #3b82f6)",
];

export default function Avatar({ name = "User", size = 38, index = 0 }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: "50%",
        background: PALETTE[index % PALETTE.length],
        display: "inline-grid",
        placeItems: "center",
        fontSize: Math.round(size * 0.34),
        fontWeight: 700,
        color: "#ffffff",
        letterSpacing: "0.02em",
        boxShadow: "0 0 0 2px rgba(255,255,255,0.12)",
      }}
    >
      {getInitials(name)}
    </span>
  );
}
