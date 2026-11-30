"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { navLinks } from "@/lib/data";
import SkillnestLogo from "@/components/ui/SkillnestLogo";

export default function Header() {
  const [activeSection, setActiveSection] = useState("portfolio-home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const sections = navLinks.map((l) => l.href.replace("#", ""));
      for (const id of sections.reverse()) {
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
    };
  }, []);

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

  const handleNavClick = (path: string) => {
    setActiveSection(path);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-3 sm:gap-4">
          {/* Logo */}
          <a
            aria-label="SKILLNEST Home"
            href="#home"
            onClick={() => handleNavClick("portfolio-home")}
            className="inline-flex items-center shrink-0 py-1 hover:scale-[1.02] transition-transform"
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
                onClick={() => handleNavClick(link.path)}
                className={`px-3 lg:px-4 py-2 rounded-full transition-all text-xs lg:text-sm font-medium whitespace-nowrap ${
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
            className={`md:hidden w-11 h-11 rounded-2xl bg-surface flex flex-col items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer ${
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
            <motion.div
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
                      onClick={() => handleNavClick(link.path)}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl text-sm flex items-center justify-between transition-all whitespace-nowrap ${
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
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Backdrop overlay when mobile menu is open */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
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
