"use client";

import { useState } from "react";
import SkillnestLogo from "@/components/ui/SkillnestLogo";
import MaterialIcon from "@/components/ui/MaterialIcon";

const DIRECT_EMAIL = "skillnest05@gmail.com";

export default function Footer() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DIRECT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked fallback ignored
    }
  };

  return (
    <footer className="w-full bg-surface-container-low py-12 pb-24 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 space-y-8">
        {/* Top Row: Brand & Direct Contact Details */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          {/* Brand + Availability Status */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3">
              <SkillnestLogo size="sm" />
              <span className="text-xs text-outline">•</span>
              <span className="text-xs font-medium text-on-surface-variant">
                Dheeraj Tolani
              </span>
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-on-surface-variant">
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="font-medium">
                Available for projects, freelance &amp; contracts
              </span>
            </div>
          </div>

          {/* Contact Details: Email (with Copy) & Location */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
            <div className="neu-raised px-3.5 sm:px-4 py-2.5 rounded-xl bg-surface flex items-center justify-between sm:justify-start gap-3 min-w-0">
              <a
                className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-tertiary hover:underline min-w-0"
                href={`mailto:${DIRECT_EMAIL}`}
              >
                <MaterialIcon name="mail" className="text-base shrink-0" />
                <span className="truncate">{DIRECT_EMAIL}</span>
              </a>
              <button
                suppressHydrationWarning
                aria-label="Copy email address"
                className={`px-2 py-1 rounded-lg text-[11px] font-label font-semibold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                  copied
                    ? "shadow-inner text-emerald-600 bg-surface"
                    : "neu-raised bg-surface text-on-surface-variant hover:text-tertiary"
                }`}
                onClick={handleCopyEmail}
                type="button"
              >
                <MaterialIcon
                  name={copied ? "check" : "content_copy"}
                  className="text-xs"
                />
                <span>{copied ? "Copied!" : "Copy"}</span>
              </button>
            </div>

            <div className="neu-raised px-3.5 sm:px-4 py-2.5 rounded-xl bg-surface flex items-center gap-2 text-xs sm:text-sm font-medium text-on-surface">
              <MaterialIcon
                name="location_on"
                className="text-base text-primary shrink-0"
              />
              <span>Jaipur, Rajasthan • Remote Worldwide</span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Copyright & Quick Links */}
        <div className="pt-6 border-t border-outline-variant/50 flex flex-col md:flex-row items-center justify-between gap-4 text-on-surface-variant text-xs sm:text-sm">
          <span className="font-medium">
            © 2024 SKILLNEST • Dheeraj Tolani. All rights reserved.
          </span>
          <div className="flex items-center gap-6 font-medium text-xs tracking-wider uppercase">
            <a className="hover:text-tertiary transition-colors" href="#home">
              Home
            </a>
            <a
              className="hover:text-tertiary transition-colors"
              href="#projects"
            >
              Projects
            </a>
            <a
              className="hover:text-tertiary transition-colors"
              href="#contact"
            >
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
