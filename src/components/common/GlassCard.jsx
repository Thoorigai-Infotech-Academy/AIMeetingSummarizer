import { motion } from "framer-motion";

export default function GlassCard({
  children,
  className = "",
  hoverLift = false,
  hero = false,
  swirl = false,
  style = {},
  onClick,
}) {
  const variantClass = hero
    ? "mm-hero-gradient"
    : swirl
      ? "mm-swirl-card"
      : hoverLift
        ? "mm-glass mm-glass-hover"
        : "mm-glass";

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hoverLift ? { y: -3, transition: { duration: 0.25 } } : undefined}
      onClick={onClick}
      style={{
        padding: "1.25rem",
        borderRadius: "var(--radius-lg)",
        ...style,
      }}
      className={`${variantClass} ${className}`}
    >
      {children}
    </motion.section>
  );
}
