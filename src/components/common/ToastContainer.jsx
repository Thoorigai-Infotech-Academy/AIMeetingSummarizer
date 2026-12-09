import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

const ICONS = {
  success: { Icon: CheckCircle2, color: "var(--status-success)" },
  error: { Icon: XCircle, color: "var(--status-danger)" },
  info: { Icon: Info, color: "var(--status-info)" },
};

export default function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      style={{
        position: "fixed",
        right: "1.25rem",
        bottom: "1.25rem",
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        gap: "0.6rem",
        maxWidth: "min(380px, calc(100vw - 2.5rem))",
      }}
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const { Icon, color } = ICONS[toast.type] || ICONS.info;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.7rem",
                padding: "0.8rem 1rem",
                borderRadius: "var(--radius-md)",
                background: "var(--bg-card-elevated)",
                backdropFilter: "blur(16px)",
                border: "1px solid var(--border-strong)",
                boxShadow: "var(--shadow-popover)",
                fontSize: "0.88rem",
              }}
            >
              <Icon size={18} style={{ color, flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{toast.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                  padding: 4,
                  display: "grid",
                }}
              >
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
