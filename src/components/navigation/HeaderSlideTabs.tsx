"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface HeaderNavItem {
  label: string;
  href: string;
}

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Interview Process", href: "/ai-interview-process" },
  { label: "Resume Coach", href: "/resume-coach" },
  { label: "FAQ", href: "/faq" },
] as const;

interface CursorPosition {
  left: number;
  width: number;
  opacity: number;
}

const HIDDEN_CURSOR: CursorPosition = {
  left: 0,
  width: 0,
  opacity: 0,
};

export function HeaderSlideTabs() {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const tabsRef = useRef<Array<HTMLLIElement | null>>([]);
  const [position, setPosition] = useState<CursorPosition>(HIDDEN_CURSOR);

  const selectedIndex = HEADER_NAV_ITEMS.findIndex(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const moveCursorToIndex = useCallback((index: number) => {
    if (index < 0) {
      setPosition((prev) => ({ ...prev, opacity: 0 }));
      return;
    }

    const targetTab = tabsRef.current[index];
    if (!targetTab) {
      return;
    }

    setPosition({
      left: targetTab.offsetLeft,
      width: targetTab.offsetWidth,
      opacity: 1,
    });
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() =>
      moveCursorToIndex(selectedIndex)
    );

    const handleResize = () => moveCursorToIndex(selectedIndex);
    window.addEventListener("resize", handleResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
    };
  }, [moveCursorToIndex, selectedIndex]);

  return (
    <nav aria-label="Primary sections" className="max-w-full">
      <ul
        onMouseLeave={() => moveCursorToIndex(selectedIndex)}
        className="relative isolate flex w-fit max-w-full items-center overflow-x-auto rounded-full border border-neutral-700 bg-neutral-950 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {HEADER_NAV_ITEMS.map((item, index) => {
          const isActive = index === selectedIndex;

          return (
            <li
              key={item.href}
              ref={(el) => {
                tabsRef.current[index] = el;
              }}
              onMouseEnter={() => moveCursorToIndex(index)}
              className="relative z-10 shrink-0"
            >
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                onFocus={() => moveCursorToIndex(index)}
                onBlur={() => moveCursorToIndex(selectedIndex)}
                className="block whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-white mix-blend-difference transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:px-4 sm:py-2 sm:text-sm"
              >
                {item.label}
              </Link>
            </li>
          );
        })}

        <motion.li
          aria-hidden="true"
          animate={{
            left: position.left,
            width: position.width,
            opacity: position.opacity,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 34 }
          }
          className="pointer-events-none absolute inset-y-1 z-0 rounded-full bg-white"
        />
      </ul>
    </nav>
  );
}
