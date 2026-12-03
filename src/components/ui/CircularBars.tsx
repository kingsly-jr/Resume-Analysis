"use client";

import { motion, useReducedMotion } from "motion/react";

interface CircularBarsProps {
  size?: "sm" | "md";
  label?: string;
}

/**
 * Animated 8-bar circular progress indicator (@su2491251/circular-bars design).
 */
export function CircularBars({
  size = "md",
  label,
}: CircularBarsProps) {
  const prefersReducedMotion = useReducedMotion();
  const isSmall = size === "sm";

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-3"
    >
      <div
        aria-hidden="true"
        className={`relative shrink-0 ${isSmall ? "h-7 w-7" : "h-10 w-10"}`}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <motion.div
            key={i}
            className={
              isSmall
                ? "absolute left-[12.5px] top-0 h-2 w-[3px] origin-[1.5px_14px] rounded-full bg-slate-900"
                : "absolute left-[18px] top-0 h-3 w-1 origin-[2px_20px] rounded-full bg-slate-900"
            }
            style={{ rotate: i * 45 }}
            animate={
              prefersReducedMotion
                ? { opacity: [0.35, 1, 0.35] }
                : { scaleY: [0.5, 1.5, 0.5], opacity: [0.4, 1, 0.4] }
            }
            transition={{
              duration: 1.2,
              repeat: Infinity,
              delay: i * 0.15,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      {label ? (
        <span className="text-xs font-medium text-slate-700">{label}</span>
      ) : (
        <span className="sr-only">Processing resume analysis...</span>
      )}
    </div>
  );
}
