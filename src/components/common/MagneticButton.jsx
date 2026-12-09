import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

export default function MagneticButton({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
  className = "",
  style = {},
  ariaLabel,
}) {
  const reduceMotion = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 24, mass: 0.6 });
  const y = useSpring(my, { stiffness: 260, damping: 24, mass: 0.6 });

  const handlePointerMove = (e) => {
    if (reduceMotion || disabled || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left - rect.width / 2) * 0.22);
    my.set((e.clientY - rect.top - rect.height / 2) * 0.26);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const baseClass = variant === "primary" ? "mm-btn-primary" : "mm-btn-ghost";

  return (
    <motion.button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      style={{ x, y, ...style }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`mm-focus ${baseClass} ${className}`}
    >
      {children}
    </motion.button>
  );
}
