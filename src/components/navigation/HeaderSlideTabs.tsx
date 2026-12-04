"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Menu, X } from "lucide-react";

export interface HeaderNavItem {
  label: string;
  sectionId: string;
  href: string;
  routeHref: string;
}

export const HEADER_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    label: "Features",
    sectionId: "features",
    href: "/#features",
    routeHref: "/features",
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
  const mobileMenuId = useId();
  const prefersReducedMotion = useReducedMotion();
  const listRef = useRef<HTMLUListElement | null>(null);
  const tabsRef = useRef<Array<HTMLLIElement | null>>([]);
  const isClickScrollingRef = useRef(false);
  const scrollUnlockTimeoutRef = useRef<number | null>(null);
  const [activeHomeIndex, setActiveHomeIndex] = useState(-1);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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
    if (!targetTab || targetTab.offsetWidth === 0) {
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

    const observer =
      typeof ResizeObserver !== "undefined" && listRef.current
        ? new ResizeObserver(() => moveCursorToIndex(selectedIndex))
        : null;
    if (observer && listRef.current) {
      observer.observe(listRef.current);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [moveCursorToIndex, selectedIndex]);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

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

      const activationOffset = 128;
      if (firstEl.getBoundingClientRect().top > window.innerHeight * 0.45) {
        setActiveHomeIndex(-1);
        return;
      }

      let currentIndex = -1;
      for (let i = 0; i < HEADER_NAV_ITEMS.length; i += 1) {
        const el = document.getElementById(HEADER_NAV_ITEMS[i].sectionId);
        if (!el) continue;
        if (
          el.getBoundingClientRect().top <=
          activationOffset + window.innerHeight * 0.25
        ) {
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
    setIsMobileMenuOpen(false);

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
    <>
      <button
        type="button"
        onClick={() => setIsMobileMenuOpen((prev) => !prev)}
        aria-expanded={isMobileMenuOpen}
        aria-controls={mobileMenuId}
        aria-label={
          isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
        }
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950 text-white transition-colors hover:border-neutral-600 hover:bg-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:hidden"
      >
        {isMobileMenuOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <nav aria-label="Primary sections" className="hidden md:block">
        <ul
          ref={listRef}
          className="relative flex w-fit items-center rounded-full border border-neutral-700 bg-neutral-950 p-1"
        >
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
                  className={`block whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 lg:px-4 lg:py-2 lg:text-sm ${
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

      {isMobileMenuOpen ? (
        <nav
          id={mobileMenuId}
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full z-40 border-b border-neutral-800 bg-black/95 px-4 py-3 backdrop-blur-md md:hidden"
        >
          <ul className="space-y-1">
            {HEADER_NAV_ITEMS.map((item, index) => {
              const isActive = index === selectedIndex;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(event) => handleTabClick(event, item, index)}
                    aria-current={isActive ? "page" : undefined}
                    className={`block rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-white text-black"
                        : "text-neutral-300 hover:bg-neutral-900 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </>
  );
}
