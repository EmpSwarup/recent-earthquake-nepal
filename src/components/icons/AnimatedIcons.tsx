import { motion, useReducedMotion } from "framer-motion";

interface IconProps {
  className?: string;
  active?: boolean;
}

/**
 * Lucide-animated style seismograph waveform icon — draws on mount and pulses subtly on hover.
 */
export function SeismicWaveIcon({ className = "size-5" }: IconProps) {
  const reduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      initial="rest"
      whileHover={reduced ? "rest" : "hover"}
      aria-hidden="true"
    >
      <motion.path
        d="M2 12h3.5l2.2-6.5 3.6 13 3-9.5 2.2 3H22"
        initial={reduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        variants={{
          rest: { pathLength: 1 },
          hover: {
            pathLength: [0.2, 1],
            transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          },
        }}
      />
    </motion.svg>
  );
}

/**
 * Lucide-animated refresh icon — rotates smoothly on hover and spins while loading.
 */
export function RefreshAnimatedIcon({
  className = "size-4",
  active = false,
}: IconProps) {
  const reduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      animate={
        active && !reduced
          ? { rotate: 360 }
          : { rotate: 0 }
      }
      transition={
        active && !reduced
          ? { repeat: Infinity, duration: 0.9, ease: "linear" }
          : { type: "spring", stiffness: 260, damping: 20 }
      }
      whileHover={reduced || active ? undefined : { rotate: 180 }}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </motion.svg>
  );
}

/**
 * Lucide-animated layers icon — separates layers slightly on hover / active state.
 */
export function LayersAnimatedIcon({
  className = "size-4",
  active = false,
}: IconProps) {
  const reduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      initial={false}
      animate={active && !reduced ? "open" : "closed"}
      whileHover={reduced ? undefined : "open"}
      aria-hidden="true"
    >
      <motion.path
        d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"
        variants={{
          closed: { y: 0 },
          open: { y: -1.2 },
        }}
        transition={{ type: "spring", stiffness: 320, damping: 22 }}
      />
      <motion.path
        d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"
        variants={{
          closed: { y: 0 },
          open: { y: 0.2 },
        }}
        transition={{ type: "spring", stiffness: 320, damping: 22 }}
      />
      <motion.path
        d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"
        variants={{
          closed: { y: 0 },
          open: { y: 1.5 },
        }}
        transition={{ type: "spring", stiffness: 320, damping: 22 }}
      />
    </motion.svg>
  );
}

/**
 * Lucide-animated locate/target icon — gentle spring scale on hover for Reset Nepal View.
 */
export function LocateAnimatedIcon({ className = "size-4" }: IconProps) {
  const reduced = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      whileHover={reduced ? undefined : { scale: 1.1 }}
      transition={{ type: "spring", stiffness: 360, damping: 20 }}
      aria-hidden="true"
    >
      <line x1="2" x2="5" y1="12" y2="12" />
      <line x1="19" x2="22" y1="12" y2="12" />
      <line x1="12" x2="12" y1="2" y2="5" />
      <line x1="12" x2="12" y1="19" y2="22" />
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" />
    </motion.svg>
  );
}

/**
 * Animated radar / concentric wave icon for live telemetry indicator.
 */
export function LiveRadarIcon({ className = "size-4" }: IconProps) {
  const reduced = useReducedMotion();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
      <motion.circle
        cx="12"
        cy="12"
        r="5.5"
        initial={{ opacity: 0.7, scale: 0.85 }}
        animate={
          reduced
            ? { opacity: 0.55, scale: 1 }
            : { opacity: [0.75, 0.15, 0.75], scale: [0.88, 1.08, 0.88] }
        }
        transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        initial={{ opacity: 0.35, scale: 0.9 }}
        animate={
          reduced
            ? { opacity: 0.25, scale: 1 }
            : { opacity: [0.4, 0.05, 0.4], scale: [0.92, 1.06, 0.92] }
        }
        transition={{ repeat: Infinity, duration: 2.6, delay: 0.4, ease: "easeInOut" }}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
}
