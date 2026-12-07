"use client";

import Link from "next/link";
import { useRef, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

type ButtonVariant = "primary" | "secondary";
type ButtonSize = "sm" | "md";

interface BaseProps {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  wrapperClassName?: string;
}

interface LinkVariantProps extends BaseProps {
  href: string;
  onClick?: () => void;
  type?: never;
  disabled?: never;
}

interface ActionVariantProps extends BaseProps {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

export type MagneticLiquidButtonProps = LinkVariantProps | ActionVariantProps;

const SPRING_CONFIG = {
  stiffness: 280,
  damping: 20,
  mass: 0.4,
};

export function MagneticLiquidButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  wrapperClassName = "",
  ...rest
}: MagneticLiquidButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, SPRING_CONFIG);
  const springY = useSpring(rawY, SPRING_CONFIG);

  const isDisabled = "disabled" in rest && Boolean(rest.disabled);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (
      prefersReducedMotion ||
      isDisabled ||
      event.pointerType !== "mouse" ||
      !wrapperRef.current
    ) {
      return;
    }

    const rect = wrapperRef.current.getBoundingClientRect();
    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);

    const clampedX = Math.max(-6, Math.min(6, offsetX * 0.18));
    const clampedY = Math.max(-4, Math.min(4, offsetY * 0.18));

    rawX.set(clampedX);
    rawY.set(clampedY);
  };

  const resetPosition = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const sizeClasses =
    size === "sm" ? "px-3.5 py-1.5 text-xs" : "px-5 py-2.5 text-sm";

  const variantClasses =
    variant === "primary"
      ? "border-white bg-white text-black hover:text-white focus-visible:text-white"
      : "border-neutral-700 bg-neutral-950 text-white hover:border-white hover:text-black focus-visible:border-white focus-visible:text-black";

  const liquidClasses =
    variant === "primary" ? "bg-neutral-900" : "bg-white";

  const sharedClasses = `group relative inline-flex items-center justify-center overflow-hidden rounded-full border font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:pointer-events-none disabled:opacity-50 ${sizeClasses} ${variantClasses} ${className}`;

  const innerContent = (
    <>
      {!isDisabled ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-2 -bottom-2 top-0 z-0 rounded-t-[48%] transition-transform duration-300 ease-out translate-y-[108%] group-hover:translate-y-0 group-hover:rounded-t-none group-focus-visible:translate-y-0 group-focus-visible:rounded-t-none ${liquidClasses}`}
        />
      ) : null}
      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </>
  );

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
      className={`inline-flex ${wrapperClassName}`}
    >
      <motion.div
        style={
          prefersReducedMotion || isDisabled
            ? undefined
            : { x: springX, y: springY }
        }
        className="inline-flex w-full"
      >
        {"href" in rest && rest.href !== undefined ? (
          <Link href={rest.href} onClick={rest.onClick} className={sharedClasses}>
            {innerContent}
          </Link>
        ) : (
          <button
            type={rest.type ?? "button"}
            onClick={rest.onClick}
            disabled={isDisabled}
            className={sharedClasses}
          >
            {innerContent}
          </button>
        )}
      </motion.div>
    </div>
  );
}
