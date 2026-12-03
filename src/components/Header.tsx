"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, m } from "framer-motion";
import { navLinks } from "@/lib/data";
import SkillnestLogo from "@/components/ui/SkillnestLogo";

export default function Header() {
  const [activeSection, setActiveSection] = useState("portfolio-home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const topBarRef = useRef<HTMLDivElement>(null);
  const settleTimerRef = useRef<number | null>(null);
  const removeUserCancelRef = useRef<(() => void) | null>(null);

  const clearPendingScroll = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (removeUserCancelRef.current) {
      removeUserCancelRef.current();
      removeUserCancelRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const sections = navLinks.map((l) => l.href.replace("#", "")).reverse();
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 120) {
            const link = navLinks.find((l) => l.href === `#${id}`);
            if (link) setActiveSection(link.path);
            return;
          }
        }
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      clearPendingScroll();
    };
  }, [clearPendingScroll]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    path: string
  ) => {
    // Allow modified/middle-clicks to open in a new tab as normal
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();
    setActiveSection(path);
    setMobileMenuOpen(false);
    clearPendingScroll();

    if (typeof window === "undefined") return;

    const targetId = href.replace(/^#/, "");
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;

    if (window.location.hash !== href) {
      window.history.pushState(null, "", href);
    }

    // Reveal below-fold sections before computing scroll offsets so
    // `content-visibility: auto` never misestimates off-screen section positions.
    document.documentElement.classList.add("sections-measured");

    const cancelOnUserScroll = () => clearPendingScroll();
    window.addEventListener("wheel", cancelOnUserScroll, { passive: true });
    window.addEventListener("touchstart", cancelOnUserScroll, { passive: true });
    removeUserCancelRef.current = () => {
      window.removeEventListener("wheel", cancelOnUserScroll);
      window.removeEventListener("touchstart", cancelOnUserScroll);
    };

    const scrollBehavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? "auto"
      : "smooth";

    const scrollToTarget = () => {
      const headerHeight = topBarRef.current?.offsetHeight ?? 80;
      const top =
        targetId === "home"
          ? 0
          : Math.max(
              0,
              window.scrollY +
                targetEl.getBoundingClientRect().top -
                headerHeight
            );
      window.scrollTo({ top, behavior: scrollBehavior });
    };

    // Start scroll after React commits menu close so fixed header collapse never aborts smooth scroll
    requestAnimationFrame(() => {
      scrollToTarget();

      // Correct final scroll offset once below-fold `content-visibility: auto` sections lay out
      settleTimerRef.current = window.setTimeout(() => {
        const headerHeight = topBarRef.current?.offsetHeight ?? 80;
        const currentTop = targetEl.getBoundingClientRect().top;
        if (targetId === "home") {
          if (window.scrollY > 12) {
            window.scrollTo({ top: 0, behavior: scrollBehavior });
          }
        } else if (Math.abs(currentTop - headerHeight) > 24) {
          scrollToTarget();
        }
        clearPendingScroll();
      }, 650);
    });
  };

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div
          ref={topBarRef}
          className="h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-3 sm:gap-4"
        >
          {/* Logo */}
          <a
            aria-label="SKILLNEST Home"
            href="#home"
            onClick={(e) => handleNavClick(e, "#home", "portfolio-home")}
            className="inline-flex items-center shrink-0 py-1 hover:scale-[1.02] transition-transform touch-manipulation"
          >
            <SkillnestLogo size="md" />
          </a>

          {/* Desktop & Tablet Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 p-1 rounded-full neu-raised bg-surface"
          >
            {navLinks.map((link) => (
              <a
                key={link.path}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href, link.path)}
                className={`px-3 lg:px-4 py-2 rounded-full transition-all text-xs lg:text-sm font-medium whitespace-nowrap touch-manipulation ${
                  activeSection === link.path
                    ? "bg-surface text-tertiary font-semibold neu-inset"
                    : "text-on-surface-variant hover:text-tertiary"
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            suppressHydrationWarning
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`md:hidden w-11 h-11 rounded-2xl bg-surface flex flex-col items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer touch-manipulation ${
              mobileMenuOpen
                ? "neu-inset text-tertiary"
                : "neu-raised text-on-surface hover:text-tertiary"
            }`}
          >
            <span
              className={`block w-5 h-0.5 rounded-full bg-current transition-transform duration-200 ${
                mobileMenuOpen ? "translate-y-[8px] rotate-45" : ""
              }`}
            />
            <span
              className={`block w-5 h-0.5 rounded-full bg-current transition-all duration-200 ${
                mobileMenuOpen ? "opacity-0 scale-x-0" : ""
              }`}
            />
            <span
              className={`block w-5 h-0.5 rounded-full bg-current transition-transform duration-200 ${
                mobileMenuOpen ? "-translate-y-[8px] -rotate-45" : ""
              }`}
            />
          </button>
        </div>

        {/* Mobile Dropdown Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <m.div
              id="mobile-nav-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="md:hidden overflow-hidden px-4 pt-2 pb-5"
            >
              <nav
                aria-label="Mobile navigation"
                className="neu-raised bg-surface rounded-3xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5"
              >
                {navLinks.map((link) => {
                  const isActive = activeSection === link.path;
                  return (
                    <a
                      key={link.path}
                      href={link.href}
                      onClick={(e) => handleNavClick(e, link.href, link.path)}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl text-sm flex items-center justify-between transition-all whitespace-nowrap touch-manipulation ${
                        isActive
                          ? "neu-inset text-tertiary font-semibold bg-surface"
                          : "neu-raised text-on-surface-variant font-medium hover:text-tertiary bg-surface"
                      }`}
                    >
                      <span>{link.label}</span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-tertiary shrink-0"
                        />
                      )}
                    </a>
                  );
                })}
              </nav>
            </m.div>
          )}
        </AnimatePresence>
      </header>

      {/* Backdrop overlay when mobile menu is open */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <m.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-20 z-40 bg-surface/65 backdrop-blur-sm md:hidden"
          />
        )}
      </AnimatePresence>
    </>
  );
}
