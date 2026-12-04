"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface HeaderNavItem {
  label: string;
  sectionId: string;
  href: string;
  routeHref: string;
}

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    label: "How It Works",
    sectionId: "how-it-works",
    href: "/#how-it-works",
    routeHref: "/how-it-works",
  },
  {
    label: "Resume Coach",
    sectionId: "resume-coach",
    href: "/#resume-coach",
    routeHref: "/resume-coach",
  },
  {
    label: "AI Interview Process",
    sectionId: "ai-interview-process",
    href: "/#ai-interview-process",
    routeHref: "/ai-interview-process",
  },
  {
    label: "FAQ",
    sectionId: "faq",
    href: "/#faq",
    routeHref: "/faq",
  },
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
  const isClickScrollingRef = useRef(false);
  const scrollUnlockTimeoutRef = useRef<number | null>(null);
  const [activeHomeIndex, setActiveHomeIndex] = useState(-1);
  const [position, setPosition] = useState<CursorPosition>(HIDDEN_CURSOR);

  const routeSelectedIndex = HEADER_NAV_ITEMS.findIndex(
    (item) => pathname === item.routeHref || pathname.startsWith(`${item.routeHref}/`)
  );

  const selectedIndex = pathname === "/" ? activeHomeIndex : routeSelectedIndex;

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

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const updateActiveSectionFromScroll = () => {
      if (isClickScrollingRef.current) {
        return;
      }

      const firstEl = document.getElementById(HEADER_NAV_ITEMS[0].sectionId);
      if (!firstEl) {
        setActiveHomeIndex(-1);
        return;
      }

      const activationOffset = 148;
      if (firstEl.getBoundingClientRect().top > window.innerHeight * 0.45) {
        setActiveHomeIndex(-1);
        return;
      }

      let currentIndex = -1;
      for (let i = 0; i < HEADER_NAV_ITEMS.length; i += 1) {
        const el = document.getElementById(HEADER_NAV_ITEMS[i].sectionId);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationOffset + window.innerHeight * 0.25) {
          currentIndex = i;
        }
      }

      setActiveHomeIndex(currentIndex);
    };

    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      const hashIndex = HEADER_NAV_ITEMS.findIndex(
        (item) => item.sectionId === hash
      );
      if (hashIndex >= 0) {
        setActiveHomeIndex(hashIndex);
      } else {
        updateActiveSectionFromScroll();
      }
    };

    const frame = window.requestAnimationFrame(syncFromHash);
    window.addEventListener("scroll", updateActiveSectionFromScroll, {
      passive: true,
    });
    window.addEventListener("hashchange", syncFromHash);

    return () => {
      window.cancelAnimationFrame(frame);
      if (scrollUnlockTimeoutRef.current !== null) {
        window.clearTimeout(scrollUnlockTimeoutRef.current);
      }
      window.removeEventListener("scroll", updateActiveSectionFromScroll);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, [pathname]);

  const handleTabClick = (
    event: MouseEvent<HTMLAnchorElement>,
    item: HeaderNavItem,
    index: number
  ) => {
    if (pathname !== "/") {
      return;
    }

    const target = document.getElementById(item.sectionId);
    if (!target) {
      return;
    }

    event.preventDefault();
    isClickScrollingRef.current = true;
    if (scrollUnlockTimeoutRef.current !== null) {
      window.clearTimeout(scrollUnlockTimeoutRef.current);
    }
    scrollUnlockTimeoutRef.current = window.setTimeout(() => {
      isClickScrollingRef.current = false;
    }, 750);
    setActiveHomeIndex(index);
    window.history.replaceState(null, "", `/#${item.sectionId}`);
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <nav aria-label="Primary sections" className="max-w-full">
      <ul className="relative flex w-fit max-w-full items-center overflow-x-auto rounded-full border border-neutral-700 bg-neutral-950 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {HEADER_NAV_ITEMS.map((item, index) => {
          const isActive = index === selectedIndex;

          return (
            <li
              key={item.href}
              ref={(el) => {
                tabsRef.current[index] = el;
              }}
              className="relative z-10 shrink-0"
            >
              <Link
                href={item.href}
                onClick={(event) => handleTabClick(event, item, index)}
                aria-current={isActive ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? "text-black"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}

        <motion.li
          aria-hidden="true"
          initial={false}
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
