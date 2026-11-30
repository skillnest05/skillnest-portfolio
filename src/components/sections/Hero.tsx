"use client";

import { motion } from "framer-motion";
import { socialLinks } from "@/lib/data";
import { SocialIcon } from "@/components/ui/SocialIcon";
import HeroShowcase from "@/components/ui/HeroShowcase";

export default function Hero() {
  return (
    <section
      className="min-h-[88vh] pt-3 pb-14 sm:pt-8 sm:pb-16 lg:py-24 px-4 sm:px-6 lg:px-12 flex items-center relative z-10"
      id="home"
    >
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
        {/* Left Column (shown below on mobile, left on desktop) */}
        <motion.div
          className="order-2 lg:order-1 lg:col-span-6 flex flex-col items-start space-y-4 sm:space-y-6"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          {/* Availability Pill */}
          <div className="neu-raised px-4 py-2 rounded-full bg-surface flex items-center gap-2.5 transition-transform hover:scale-105 cursor-default">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold tracking-wide text-on-surface-variant font-label">
              Available for Freelance &amp; Internships
            </span>
          </div>

          {/* Typography */}
          <div className="space-y-1.5 sm:space-y-2">
            <h1 className="text-4xl sm:text-6xl lg:text-[52px] xl:text-[64px] font-headline font-bold text-on-surface tracking-tight leading-tight">
              Hi, I&apos;m <span className="text-tertiary">Dheeraj</span>
            </h1>
            <p className="text-xl sm:text-3xl font-headline font-semibold text-tertiary tracking-tight">
              MERN Stack Developer
            </p>
            <p className="text-sm sm:text-lg text-on-surface-variant max-w-xl font-normal leading-relaxed pt-1 sm:pt-2">
              Building fast, beautiful, and intelligent web experiences.
              Combining modern scalable full-stack architecture with thoughtful
              neomorphic UI design.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-3 w-full sm:w-auto">
            <a
              className="neu-raised-fab px-6 py-3 sm:px-8 sm:py-3.5 rounded-xl bg-tertiary text-on-tertiary font-semibold text-sm flex items-center gap-2 sm:gap-2.5 hover:bg-tertiary-container hover:text-on-tertiary-container transition-all group"
              href="#projects"
            >
              <span>View My Work</span>
              <span className="material-symbols-outlined text-lg transition-transform group-hover:translate-x-1">
                arrow_forward
              </span>
            </a>
            <a
              className="neu-raised px-5 py-3 sm:px-7 sm:py-3.5 rounded-xl bg-surface text-tertiary font-semibold text-sm hover:scale-[1.02] transition-transform"
              href="#contact"
            >
              Let&apos;s Talk
            </a>
          </div>

          {/* Social Row */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-3 sm:pt-5">
            <span className="text-xs uppercase font-label tracking-widest text-outline">
              Connect:
            </span>
            <div className="flex items-center gap-3">
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  aria-label={link.label}
                  className="w-10 h-10 rounded-full neu-raised bg-surface flex items-center justify-center text-on-surface-variant hover:text-tertiary hover:scale-110 transition-all"
                  href={link.href}
                  rel="noreferrer"
                  target={link.icon !== "email" ? "_blank" : undefined}
                >
                  <SocialIcon type={link.icon} />
                </a>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right Column — Interactive 3D Canvas Visualization (shown on top on mobile) */}
        <motion.div
          className="order-1 lg:order-2 lg:col-span-6 w-full flex items-center justify-center relative"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
        >
          <HeroShowcase />
        </motion.div>
      </div>
    </section>
  );
}
