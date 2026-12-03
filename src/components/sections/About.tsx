"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, m, useInView } from "framer-motion";
import {
  certificates as fallbackCertificates,
  CV_URL,
  milestones,
  type Certificate,
} from "@/lib/data";
import MaterialIcon from "@/components/ui/MaterialIcon";

type RightPanelView = "milestones" | "certificates";

const CERT_ICON_BG: Record<string, string> = {
  "text-tertiary": "bg-tertiary-fixed/55",
  "text-primary": "bg-primary-fixed/65",
  "text-emerald-600": "bg-emerald-100/80",
};

export default function About() {
  const [activeView, setActiveView] = useState<RightPanelView>("milestones");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cvNotice, setCvNotice] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [certificateItems, setCertificateItems] = useState<Certificate[]>(
    fallbackCertificates
  );
  const [certsLoadedFromBlob, setCertsLoadedFromBlob] = useState(false);
  const [isLoadingCerts, setIsLoadingCerts] = useState(false);
  const [activeCertificate, setActiveCertificate] =
    useState<Certificate | null>(null);

  const rightPanelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const certsFetchPromiseRef = useRef<Promise<Certificate[] | null> | null>(
    null
  );
  const isRightPanelInView = useInView(rightPanelRef, {
    once: true,
    margin: "-40px",
  });
  const shouldPrefetchCerts = useInView(rightPanelRef, {
    once: true,
    margin: "240px 0px",
  });

  const loadCertificatesFromBlob = useCallback(async (): Promise<
    Certificate[] | null
  > => {
    if (certsLoadedFromBlob) return null;
    if (certsFetchPromiseRef.current) return certsFetchPromiseRef.current;

    const promise = (async () => {
      setIsLoadingCerts(true);
      try {
        const res = await fetch("/api/certificates", { cache: "no-store" });
        if (!res.ok) return null;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          items?: Certificate[];
        } | null;

        if (data?.ok && Array.isArray(data.items) && data.items.length > 0) {
          setCertificateItems(data.items);
          setCertsLoadedFromBlob(true);
          return data.items;
        }
        return null;
      } catch {
        return null;
      } finally {
        setIsLoadingCerts(false);
        certsFetchPromiseRef.current = null;
      }
    })();

    certsFetchPromiseRef.current = promise;
    return promise;
  }, [certsLoadedFromBlob]);

  useEffect(() => {
    if (shouldPrefetchCerts || activeView === "certificates") {
      void loadCertificatesFromBlob();
    }
  }, [shouldPrefetchCerts, activeView, loadCertificatesFromBlob]);

  useEffect(() => {
    if (!activeCertificate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveCertificate(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeCertificate]);

  const handleOpenCertificate = useCallback(
    async (cert: Certificate) => {
      setActiveCertificate(cert);
      if (!cert.fileUrl) {
        const freshItems = await loadCertificatesFromBlob();
        const updated = freshItems?.find((item) => item.id === cert.id);
        if (updated) {
          setActiveCertificate(updated);
        }
      }
    },
    [loadCertificatesFromBlob]
  );

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(new Set(certificateItems.map((c) => c.category))),
    ],
    [certificateItems]
  );

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificateItems.filter((cert) => {
      const matchesCategory =
        selectedCategory === "All" || cert.category === selectedCategory;
      const matchesQuery =
        !q ||
        cert.title.toLowerCase().includes(q) ||
        cert.issuer.toLowerCase().includes(q) ||
        cert.date.toLowerCase().includes(q) ||
        cert.category.toLowerCase().includes(q) ||
        cert.summary.toLowerCase().includes(q) ||
        cert.skills.some((s) => s.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [certificateItems, searchQuery, selectedCategory]);

  const switchRightPanel = (
    nextView: RightPanelView,
    scrollOnMobile = false
  ) => {
    setActiveView(nextView);
    setSelectedCategory("All");
    setSearchQuery("");
    setShowBackToTop(false);

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }

    if (
      scrollOnMobile &&
      typeof window !== "undefined" &&
      window.innerWidth < 1024
    ) {
      setTimeout(() => {
        rightPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    }
  };

  const handleCvClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (CV_URL === "#") {
      e.preventDefault();
      setCvNotice(true);
      setTimeout(() => setCvNotice(false), 3600);
    }
  };

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setShowBackToTop(e.currentTarget.scrollTop > 120);
  };

  const scrollListToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isCertificatesActive = activeView === "certificates";

  return (
    <section
      className="below-fold-section py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-surface-container-lowest/60 relative z-10"
      id="about"
    >
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left Column: Avatar + About Me Content + Action Buttons */}
        <m.div
          className="lg:col-span-5 neu-raised rounded-3xl bg-surface p-6 sm:p-8 flex flex-col justify-between space-y-6"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.45 }}
        >
          {/* 3D Developer Studio Portrait */}
          <div className="neu-raised rounded-2xl bg-surface p-1.5 group">
            <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-surface-container">
              <Image
                alt="Dheeraj Tolani 3D Developer Studio Portrait"
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                src="/images/about-studio-avatar.jpg"
                width={1376}
                height={768}
                sizes="(max-width: 1024px) 92vw, 460px"
                loading="lazy"
              />
            </div>
          </div>

          {/* About Me Content under Avatar */}
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold tracking-[0.25em] text-tertiary font-label uppercase">
                About Me
              </span>
              <h2 className="text-2xl sm:text-3xl font-headline font-bold text-on-surface mt-1 leading-tight">
                The Developer Behind{" "}
                <span className="text-tertiary">SKILLNEST</span>
              </h2>
            </div>

            <div className="space-y-3 text-on-surface-variant font-normal leading-relaxed text-sm sm:text-[15px]">
              <p>
                I&apos;m Dheeraj Tolani — a passionate full-stack developer and
                2nd-year B.Tech CSE (AI) student. I love building clean,
                performant web applications using the MERN stack and exploring
                how modern AI systems can elevate everyday human experiences.
              </p>
              <p>
                Driven by crafting intuitive digital solutions, I combine
                rigorous modern engineering with thoughtful UI design
                principles. Currently diving deep into generative AI workflows,
                API orchestration, and distributed cloud backends.
              </p>
            </div>
          </div>

          {/* Two Action Buttons under About Me Content */}
          <div className="pt-1 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              {/* Button 1: Download CV */}
              <a
                href={CV_URL}
                download={CV_URL !== "#" ? "Dheeraj-Tolani-Resume.pdf" : undefined}
                onClick={handleCvClick}
                className="neu-raised-fab px-4 py-3.5 rounded-2xl bg-tertiary text-on-tertiary font-semibold text-sm hover:bg-tertiary-container hover:text-on-tertiary-container transition-all flex items-center justify-center gap-2 group cursor-pointer whitespace-nowrap"
              >
                <span>Download CV</span>
                <MaterialIcon
                  name="download"
                  className="text-lg group-hover:translate-y-0.5 transition-transform"
                />
              </a>

              {/* Button 2: Certificates Switcher */}
              <button
                type="button"
                suppressHydrationWarning
                aria-pressed={isCertificatesActive}
                onClick={() =>
                  switchRightPanel(
                    isCertificatesActive ? "milestones" : "certificates",
                    true
                  )
                }
                className={`px-4 py-3.5 rounded-2xl font-semibold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap bg-surface ${
                  isCertificatesActive
                    ? "neu-inset text-tertiary"
                    : "neu-raised text-on-surface hover:text-tertiary"
                }`}
              >
                <MaterialIcon
                  name="workspace_premium"
                  className="text-lg text-tertiary"
                />
                <span>Certificates</span>
                <span className="min-w-[1.5rem] h-6 px-2 rounded-full bg-surface text-[11px] font-mono font-bold text-tertiary inline-flex items-center justify-center shadow-[3px_3px_6px_rgba(46,48,64,0.16),-2px_-2px_5px_rgba(255,255,255,0.92)]">
                  {certificateItems.length}
                </span>
              </button>
            </div>

            {/* Helpful note when CV_URL placeholder is still "#" */}
            <AnimatePresence>
              {cvNotice && (
                <m.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-xs text-tertiary font-medium bg-surface neu-inset px-3.5 py-2 rounded-xl text-center"
                >
                  Place your resume at{" "}
                  <code className="font-mono">public/cv.pdf</code> and set{" "}
                  <code className="font-mono">CV_URL = &quot;/cv.pdf&quot;</code>{" "}
                  in <code className="font-mono">src/lib/data.ts</code>.
                </m.p>
              )}
            </AnimatePresence>
          </div>
        </m.div>

        {/* Right Column: Equal-Height Milestones / Certificates Panel */}
        <m.div
          ref={rightPanelRef}
          className="lg:col-span-7 relative h-[580px] sm:h-[640px] lg:h-auto scroll-mt-24"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.45, delay: 0.08 }}
        >
          <div className="lg:absolute lg:inset-0 h-full rounded-3xl neu-raised bg-surface p-5 sm:p-7 flex flex-col">
            {/* Sticky Panel Header: Title + Cross Close Button in Certificate Mode */}
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl neu-inset bg-surface flex items-center justify-center text-tertiary shrink-0">
                  <MaterialIcon
                    name={isCertificatesActive ? "workspace_premium" : "timeline"}
                    className="text-lg"
                  />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-headline font-bold text-on-surface leading-tight">
                    {isCertificatesActive
                      ? "Verified Certificates"
                      : "Milestones & Journey"}
                  </h3>
                  <p className="text-[11px] font-label text-on-surface-variant">
                    {isCertificatesActive
                      ? `Showing ${filteredCertificates.length} of ${certificateItems.length} certificates`
                      : `${milestones.length} milestones`}
                  </p>
                </div>
              </div>

              {isCertificatesActive && (
                <button
                  type="button"
                  suppressHydrationWarning
                  aria-label="Close certificates and return to milestones"
                  title="Back to Milestones"
                  onClick={() => switchRightPanel("milestones")}
                  className="w-9 h-9 rounded-full neu-raised bg-surface text-on-surface-variant hover:text-tertiary hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer shrink-0"
                >
                  <MaterialIcon name="close" className="text-lg" />
                </button>
              )}
            </div>

            {/* Search & Header-Style Category Filter Bar (Certificates view only) */}
            {isCertificatesActive && (
              <div className="pt-4 pb-3 space-y-3 shrink-0">
                <div className="neu-inset rounded-xl bg-surface px-3.5 py-2 flex items-center gap-2">
                  <MaterialIcon name="search" className="text-base text-outline" />
                  <input
                    type="search"
                    suppressHydrationWarning
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search certificates"
                    placeholder="Search certificates by title, issuer, skill, or year..."
                    className="w-full bg-transparent text-xs sm:text-sm text-on-surface placeholder:text-outline focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label="Clear search"
                      onClick={() => setSearchQuery("")}
                      className="text-outline hover:text-tertiary transition-colors flex items-center cursor-pointer"
                    >
                      <MaterialIcon name="close" className="text-base" />
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto no-scrollbar py-2.5 px-3 -mx-3">
                  <div className="inline-flex items-center gap-1 p-1 rounded-full neu-raised bg-surface">
                    {categories.map((cat) => {
                      const isSelected = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          suppressHydrationWarning
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-3.5 py-1.5 rounded-full transition-all text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 ${
                            isSelected
                              ? "bg-surface text-tertiary font-semibold neu-inset"
                              : "text-on-surface-variant hover:text-tertiary"
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable List / Grid Viewport */}
            <div
              ref={scrollContainerRef}
              onScroll={handleListScroll}
              className={`flex-1 min-h-0 overflow-y-auto silk-scrollbar rounded-2xl neu-inset bg-surface-container-low/40 px-4 sm:px-5 py-4 ${
                isCertificatesActive ? "" : "mt-4"
              }`}
            >
              <AnimatePresence mode="wait">
                {!isCertificatesActive ? (
                  <m.div
                    key="milestones-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="relative pl-6 space-y-4">
                      {/* Vertical timeline track */}
                      <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-tertiary-container/60" />

                      {milestones.map((milestone, i) => (
                        <m.div
                          key={`${milestone.year}-${milestone.title}`}
                          initial={{ opacity: 0, x: -16 }}
                          animate={
                            isRightPanelInView
                              ? { opacity: 1, x: 0 }
                              : { opacity: 0, x: -16 }
                          }
                          transition={{
                            duration: 0.42,
                            delay: 0.1 + Math.min(i * 0.12, 0.72),
                            ease: "easeOut",
                          }}
                          className="relative group"
                        >
                          <div
                            className={`absolute -left-[19px] top-4 w-3 h-3 rounded-full ${milestone.dotColor} ring-4 ring-surface`}
                          />
                          <div className="neu-raised p-4 rounded-2xl bg-surface transition-transform duration-200 group-hover:-translate-y-0.5">
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                              <span className={`${milestone.yearColor} font-label`}>
                                {milestone.year}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md bg-surface-container text-on-surface-variant text-[11px]">
                                {milestone.label}
                              </span>
                            </div>
                            <h4 className="text-sm font-semibold text-on-surface mt-1.5">
                              {milestone.title}
                            </h4>
                            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                              {milestone.description}
                            </p>
                          </div>
                        </m.div>
                      ))}
                    </div>
                  </m.div>
                ) : (
                  <m.div
                    key="certificates-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    {filteredCertificates.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        {filteredCertificates.map((cert, i) => (
                          <m.article
                            key={cert.id}
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                              duration: 0.35,
                              delay: 0.06 + Math.min(i * 0.08, 0.48),
                              ease: "easeOut",
                            }}
                            className="neu-raised rounded-2xl bg-surface p-4 flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                    CERT_ICON_BG[cert.accentColor] ??
                                    "bg-surface-container"
                                  } ${cert.accentColor}`}
                                >
                                  <MaterialIcon name={cert.icon} className="text-xl" />
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant font-mono text-[10px] font-semibold">
                                    {cert.date}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-tertiary-fixed/70 text-tertiary font-label text-[10px] font-semibold">
                                    {cert.category}
                                  </span>
                                </div>
                              </div>

                              <h4 className="text-sm font-headline font-bold text-on-surface mt-3 leading-snug">
                                {cert.title}
                              </h4>
                              <p className="text-[11px] font-medium text-tertiary mt-0.5">
                                {cert.issuer}
                              </p>
                              <p className="text-xs text-on-surface-variant mt-2 leading-relaxed">
                                {cert.summary}
                              </p>
                            </div>

                            <div className="space-y-2.5 pt-1">
                              <div className="flex flex-wrap gap-1.5">
                                {cert.skills.slice(0, 3).map((skill) => (
                                  <span
                                    key={skill}
                                    className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface text-[10px] font-mono font-medium"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-outline-variant/40 text-[11px]">
                                {cert.credentialId ? (
                                  <span
                                    title={`Credential ID: ${cert.credentialId}`}
                                    className="font-mono text-outline truncate max-w-[135px]"
                                  >
                                    ID: {cert.credentialId}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                                    <MaterialIcon name="verified" className="text-xs" />
                                    Verified
                                  </span>
                                )}

                                <div className="flex items-center gap-2 ml-auto shrink-0">
                                  {cert.verifyUrl && (
                                    <a
                                      href={cert.verifyUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 font-semibold text-on-surface-variant hover:text-tertiary hover:underline"
                                    >
                                      <span>Verify</span>
                                      <MaterialIcon name="open_in_new" className="text-xs" />
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    suppressHydrationWarning
                                    onClick={() => void handleOpenCertificate(cert)}
                                    className="neu-raised px-2.5 py-1 rounded-lg bg-surface text-tertiary hover:bg-tertiary hover:text-on-tertiary font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
                                  >
                                    <MaterialIcon name="visibility" className="text-xs" />
                                    <span>View Certificate</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </m.article>
                        ))}
                      </div>
                    ) : (
                      <EmptyFilterState
                        label="certificates"
                        onReset={() => {
                          setSearchQuery("");
                          setSelectedCategory("All");
                        }}
                      />
                    )}
                  </m.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subtle Bottom Bar / Scroll-to-Top Helper */}
            <div className="pt-3 mt-2 border-t border-outline-variant/35 flex items-center justify-between gap-2 text-[11px] text-outline shrink-0">
              <span>
                {isCertificatesActive
                  ? "Scroll list inside panel • Click × above to return to Milestones"
                  : "Scroll list inside panel • Click Certificates to view credentials"}
              </span>
              {showBackToTop && (
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={scrollListToTop}
                  className="neu-raised px-2.5 py-1 rounded-lg bg-surface text-tertiary font-semibold inline-flex items-center gap-1 hover:scale-105 transition-transform cursor-pointer"
                >
                  <MaterialIcon name="arrow_upward" className="text-xs" />
                  <span>Top</span>
                </button>
              )}
            </div>
          </div>
        </m.div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeCertificate && (
              <m.div
                key="certificate-viewer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setActiveCertificate(null)}
                className="fixed inset-0 z-[100] bg-on-surface/50 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
              >
                <m.div
                  key={activeCertificate.id}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="certificate-viewer-title"
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-4xl max-h-[92vh] neu-raised rounded-3xl bg-surface flex flex-col overflow-hidden"
                >
                  {/* Modal Header */}
                  <div className="px-4 sm:px-6 py-4 border-b border-outline-variant/40 flex items-start justify-between gap-3 shrink-0">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          CERT_ICON_BG[activeCertificate.accentColor] ??
                          "bg-surface-container"
                        } ${activeCertificate.accentColor}`}
                      >
                        <MaterialIcon
                          name={activeCertificate.icon}
                          className="text-xl"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3
                          id="certificate-viewer-title"
                          className="text-sm sm:text-base font-headline font-bold text-on-surface leading-snug break-words"
                        >
                          {activeCertificate.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium text-tertiary">
                            {activeCertificate.issuer}
                          </span>
                          {activeCertificate.date && (
                            <>
                              <span aria-hidden="true">•</span>
                              <span>{activeCertificate.date}</span>
                            </>
                          )}
                          {activeCertificate.fileType && (
                            <>
                              <span aria-hidden="true">•</span>
                              <span className="uppercase font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
                                {activeCertificate.fileType}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      suppressHydrationWarning
                      aria-label="Close certificate viewer"
                      onClick={() => setActiveCertificate(null)}
                      className="w-9 h-9 rounded-full neu-raised bg-surface text-on-surface-variant hover:text-tertiary hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <MaterialIcon name="close" className="text-lg" />
                    </button>
                  </div>

                  {/* Modal Body: Image or PDF Preview */}
                  <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 bg-surface-container/60">
                    {!activeCertificate.fileUrl ? (
                      <div className="neu-inset rounded-2xl bg-surface p-8 text-center flex flex-col items-center justify-center gap-3 min-h-[260px]">
                        <MaterialIcon
                          name={isLoadingCerts ? "sync" : "workspace_premium"}
                          className={`text-3xl text-tertiary ${
                            isLoadingCerts ? "animate-spin" : ""
                          }`}
                        />
                        <p className="text-sm font-medium text-on-surface-variant">
                          {isLoadingCerts
                            ? "Fetching certificate from Vercel Blob..."
                            : "Certificate preview is currently unavailable."}
                        </p>
                      </div>
                    ) : activeCertificate.fileType === "pdf" ? (
                      <div className="space-y-3">
                        <div className="neu-inset rounded-2xl overflow-hidden bg-white">
                          <iframe
                            title={`${activeCertificate.title} certificate preview`}
                            src={`${activeCertificate.fileUrl}#view=FitH`}
                            className="w-full h-[54vh] sm:h-[62vh] border-0 bg-white block"
                          />
                        </div>
                        <p className="text-[11px] text-center text-on-surface-variant sm:hidden">
                          If your mobile browser does not display embedded PDFs
                          inline, use{" "}
                          <span className="font-semibold text-tertiary">
                            Open Full View
                          </span>{" "}
                          or{" "}
                          <span className="font-semibold text-tertiary">
                            Download
                          </span>{" "}
                          below.
                        </p>
                      </div>
                    ) : (
                      <div className="neu-inset rounded-2xl bg-surface p-2 sm:p-3 flex items-center justify-center">
                        {/* Dynamic Blob URL with varying natural aspect ratios */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeCertificate.fileUrl}
                          alt={`${activeCertificate.title} certificate from ${activeCertificate.issuer}`}
                          className="w-full max-h-[64vh] object-contain rounded-xl bg-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Modal Footer */}
                  <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-outline-variant/40 bg-surface flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {activeCertificate.credentialId && (
                        <span className="px-2.5 py-1 rounded-lg bg-surface-container font-mono text-on-surface font-medium">
                          ID: {activeCertificate.credentialId}
                        </span>
                      )}
                      <span className="text-on-surface-variant hidden sm:inline">
                        Hosted via Vercel Blob
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      {activeCertificate.verifyUrl && (
                        <a
                          href={activeCertificate.verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neu-raised px-3 py-2 rounded-xl bg-surface text-xs font-semibold text-on-surface hover:text-tertiary inline-flex items-center gap-1.5 transition-colors"
                        >
                          <MaterialIcon
                            name="verified"
                            className="text-sm text-emerald-600"
                          />
                          <span>Verify</span>
                        </a>
                      )}
                      {activeCertificate.fileUrl && (
                        <a
                          href={activeCertificate.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neu-raised px-3 py-2 rounded-xl bg-surface text-xs font-semibold text-tertiary hover:scale-[1.02] inline-flex items-center gap-1.5 transition-transform"
                        >
                          <MaterialIcon name="open_in_new" className="text-sm" />
                          <span>Open Full View</span>
                        </a>
                      )}
                      {activeCertificate.downloadUrl && (
                        <a
                          href={activeCertificate.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neu-raised-fab px-3.5 py-2 rounded-xl bg-tertiary text-on-tertiary text-xs font-semibold hover:bg-tertiary-container hover:text-on-tertiary-container inline-flex items-center gap-1.5 transition-colors"
                        >
                          <MaterialIcon name="download" className="text-sm" />
                          <span>Download</span>
                        </a>
                      )}
                    </div>
                  </div>
                </m.div>
              </m.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}

function EmptyFilterState({
  label,
  onReset,
}: {
  label: string;
  onReset: () => void;
}) {
  return (
    <div className="neu-inset rounded-2xl bg-surface p-8 text-center flex flex-col items-center justify-center gap-3 my-4">
      <MaterialIcon name="search_off" className="text-3xl text-outline" />
      <p className="text-sm font-medium text-on-surface-variant">
        No matching {label} found for your current filter.
      </p>
      <button
        type="button"
        suppressHydrationWarning
        onClick={onReset}
        className="neu-raised px-4 py-2 rounded-xl bg-surface text-xs font-semibold text-tertiary hover:scale-105 transition-transform cursor-pointer"
      >
        Reset Filters
      </button>
    </div>
  );
}
