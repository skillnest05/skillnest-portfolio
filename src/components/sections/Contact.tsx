"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactSchema, type ContactFormValues } from "@/lib/contact-schema";
import MaterialIcon, { type MaterialIconName } from "@/components/ui/MaterialIcon";

const ORBIT_TICKS = Array.from({ length: 24 }, (_, idx) => idx * 15);

const collaborationSteps: {
  step: string;
  tag: string;
  title: string;
  description: string;
  icon: MaterialIconName;
  dotColor: string;
  accentText: string;
}[] = [
  {
    step: "Step 01",
    tag: "Within 24h",
    title: "Discovery & Scope",
    description:
      "I review your inquiry and reply promptly to align on project goals, technical stack, and realistic timelines.",
    icon: "forum",
    dotColor: "bg-tertiary",
    accentText: "text-tertiary",
  },
  {
    step: "Step 02",
    tag: "Iterative",
    title: "Architecture & Build",
    description:
      "Clean full-stack engineering using MERN, Next.js, and AI workflows with regular progress previews.",
    icon: "code_blocks",
    dotColor: "bg-primary",
    accentText: "text-primary",
  },
  {
    step: "Step 03",
    tag: "Production",
    title: "Launch & Handoff",
    description:
      "Thorough testing, performance optimization, live deployment, and clean documentation ready to scale.",
    icon: "rocket_launch",
    dotColor: "bg-emerald-500",
    accentText: "text-emerald-600",
  },
];

export default function Contact() {
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentName, setSentName] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
      sk_hp_token: "",
    },
  });

  // Pre-fill Subject when visitor clicks "Request Service" in the Services section
  useEffect(() => {
    const handleSelectService = (event: Event) => {
      const customEvent = event as CustomEvent<{ subject?: string }>;
      const subject = customEvent.detail?.subject;
      if (!subject) return;

      setSubmitStatus("idle");
      setServerError(null);
      setValue("subject", subject, { shouldDirty: true, shouldValidate: true });

      setTimeout(() => {
        document.getElementById("message")?.focus({ preventScroll: true });
      }, 350);
    };

    window.addEventListener("skillnest:select-service", handleSelectService);
    return () =>
      window.removeEventListener("skillnest:select-service", handleSelectService);
  }, [setValue]);

  const CONTACT_COOLDOWN_KEY = "skillnest_contact_cooldown_v1";
  const SUCCESS_COOLDOWN_SEC = 30;
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number>(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACT_COOLDOWN_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { blockedUntil?: unknown };
      if (
        typeof parsed?.blockedUntil === "number" &&
        Number.isFinite(parsed.blockedUntil) &&
        parsed.blockedUntil > Date.now()
      ) {
        setCooldownUntil(parsed.blockedUntil);
      } else {
        window.localStorage.removeItem(CONTACT_COOLDOWN_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
  }, []);

  useEffect(() => {
    if (cooldownUntil === 0) {
      setCooldownRemainingSec(0);
      return;
    }

    const clearExpiredCooldown = () => {
      setCooldownRemainingSec(0);
      setCooldownUntil(0);
      try {
        window.localStorage.removeItem(CONTACT_COOLDOWN_KEY);
      } catch {
        // Ignore storage errors
      }
    };

    const syncRemaining = () => {
      const remaining = Math.ceil((cooldownUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        clearExpiredCooldown();
        return false;
      }
      setCooldownRemainingSec(remaining);
      return true;
    };

    if (!syncRemaining()) return;
    const timer = window.setInterval(() => {
      if (!syncRemaining()) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  const applyCooldown = (seconds: number) => {
    const safeSec = Math.max(1, Math.ceil(seconds));
    const until = Date.now() + safeSec * 1000;
    setCooldownUntil(until);
    setCooldownRemainingSec(safeSec);
    try {
      window.localStorage.setItem(
        CONTACT_COOLDOWN_KEY,
        JSON.stringify({ blockedUntil: until })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const formatCooldownTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  };

  const onSubmit = async (values: ContactFormValues) => {
    if (cooldownRemainingSec > 0) {
      setSubmitStatus("error");
      setServerError(
        `Please wait ${formatCooldownTime(cooldownRemainingSec)} before sending another message.`
      );
      return;
    }

    setSubmitStatus("sending");
    setServerError(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        retryAfterSec?: number;
      };

      if (!response.ok) {
        if (response.status === 429) {
          const headerRetry = Number(response.headers.get("Retry-After"));
          const retrySec =
            typeof payload.retryAfterSec === "number" &&
            Number.isFinite(payload.retryAfterSec) &&
            payload.retryAfterSec > 0
              ? payload.retryAfterSec
              : Number.isFinite(headerRetry) && headerRetry > 0
                ? headerRetry
                : 60;
          applyCooldown(retrySec);
        }

        setSubmitStatus("error");
        setServerError(
          payload.error || "Could not send your message. Please try again."
        );
        return;
      }

      setSentName(values.name.trim());
      setSubmitStatus("sent");
      applyCooldown(SUCCESS_COOLDOWN_SEC);
      reset();
    } catch {
      setSubmitStatus("error");
      setServerError("Network error while sending. Please try again.");
    }
  };

  return (
    <section
      className="below-fold-section py-20 sm:py-24 px-4 sm:px-6 lg:px-12 bg-surface-container-lowest/60 relative z-10"
      id="contact"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-10 sm:mb-14">
          <span className="text-xs font-bold tracking-[0.25em] text-tertiary font-label uppercase">
            Get in Touch
          </span>
          <h2 className="text-3xl sm:text-4xl font-headline font-bold text-on-surface mt-1">
            Let&apos;s Work Together
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant mt-2">
            Have an idea, project, or open role? Fill out the form below to
            start a conversation.
          </p>
        </div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left: Form Column -> Transitions into Sent Animation View on Success */}
          <m.div
            className="lg:col-span-7 neu-raised p-5 sm:p-8 lg:p-10 rounded-3xl bg-surface flex flex-col justify-between relative overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <AnimatePresence mode="wait">
              {submitStatus === "sent" ? (
                <m.div
                  key="sent-view"
                  className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-6"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                >
                  {/* Animated 3-Ring Paper Plane Dispatch Sculpture */}
                  <div
                    className="relative flex items-center justify-center"
                    style={{ perspective: "800px" }}
                  >
                    {/* Ring 1: Outer Raised Compass Ring with Light Sweep & 24 Rippling Ticks */}
                    <m.div
                      className="w-52 h-52 sm:w-60 sm:h-60 rounded-full neu-raised bg-surface flex items-center justify-center relative"
                      animate={{
                        rotateX: [-3, 3, -3],
                        rotateY: [3, -3, 3],
                      }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <m.div
                        className="absolute inset-0 rounded-full pointer-events-none"
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 8,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                        style={{
                          background:
                            "conic-gradient(from 0deg, rgba(16,185,129,0.35) 0deg, rgba(255,255,255,0.65) 45deg, transparent 115deg, transparent 360deg)",
                          WebkitMaskImage:
                            "radial-gradient(circle, transparent 69%, black 72%, black 100%)",
                          maskImage:
                            "radial-gradient(circle, transparent 69%, black 72%, black 100%)",
                        }}
                      />

                      <m.div
                        className="absolute inset-2 rounded-full pointer-events-none"
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 18,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                      >
                        {ORBIT_TICKS.map((deg, idx) => (
                          <m.span
                            key={deg}
                            className="absolute top-0 left-1/2 -translate-x-1/2 origin-[50%_96px] sm:origin-[50%_112px]"
                            style={{ transform: `rotate(${deg}deg)` }}
                            animate={{ opacity: [0.35, 1, 0.35] }}
                            transition={{
                              duration: 2.2,
                              delay: (idx / ORBIT_TICKS.length) * 2.2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                          >
                            <span
                              className={`block rounded-full ${
                                deg % 90 === 0
                                  ? "w-1 h-2.5 bg-emerald-500"
                                  : "w-0.5 h-1.5 bg-outline/60"
                              }`}
                            />
                          </m.span>
                        ))}
                      </m.div>

                      {/* Ring 2: Recessed Well with Counter-Rotating Sheen & Expanding Signal Ripple */}
                      <div className="w-38 h-38 sm:w-44 sm:h-44 rounded-full bg-surface shadow-inner flex items-center justify-center relative overflow-hidden">
                        <m.div
                          className="absolute inset-0 rounded-full pointer-events-none"
                          animate={{ rotate: -360 }}
                          transition={{
                            duration: 7,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                          style={{
                            background:
                              "conic-gradient(from 180deg, rgba(16,185,129,0.28) 0deg, rgba(16,185,129,0.08) 60deg, transparent 110deg, transparent 360deg)",
                          }}
                        />

                        <m.div
                          className="absolute inset-3 rounded-full pointer-events-none"
                          animate={{
                            scale: [0.88, 1.16],
                            opacity: [0.65, 0],
                          }}
                          transition={{
                            duration: 1.8,
                            repeat: Infinity,
                            ease: "easeOut",
                          }}
                          style={{ border: "1.5px solid #10b981" }}
                        />

                        {/* Ring 3: Inner Raised Pad with Paper Plane Launch + Check Bloom */}
                        <m.div
                          className="w-28 h-28 sm:w-32 sm:h-32 rounded-full neu-raised-fab bg-surface flex items-center justify-center relative overflow-visible z-10"
                          animate={{ scale: [1, 1.03, 1] }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        >
                          {/* Launching Paper Plane */}
                          <m.div
                            className="absolute flex items-center justify-center"
                            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                            animate={{
                              x: [0, 95],
                              y: [0, -85],
                              scale: [1, 0.35],
                              opacity: [1, 0],
                            }}
                            transition={{ duration: 0.75, ease: "easeIn" }}
                          >
                            <PaperPlaneIcon />
                          </m.div>

                          {/* Emerald Dispatched Icon Bloom */}
                          <m.div
                            className="w-16 h-16 rounded-2xl bg-surface shadow-inner flex items-center justify-center text-emerald-500"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{
                              delay: 0.45,
                              type: "spring",
                              stiffness: 220,
                            }}
                          >
                            <MaterialIcon
                              name="mark_email_read"
                              className="text-4xl"
                            />
                          </m.div>
                        </m.div>
                      </div>
                    </m.div>
                  </div>

                  {/* Sent Confirmation Copy & Action */}
                  <div className="space-y-2 max-w-md">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface shadow-inner text-[11px] font-mono font-semibold text-emerald-600 uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Dispatched to Inbox
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-headline font-bold text-on-surface pt-1">
                      Message Sent!
                    </h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                      Thank you{sentName ? `, ${sentName}` : ""}! Your inquiry
                      has been delivered to my inbox. I&apos;ll review the
                      details and reply within 24 hours.
                    </p>
                  </div>

                  <button
                    suppressHydrationWarning
                    className="neu-raised px-6 py-3 rounded-xl bg-surface text-tertiary font-semibold text-xs sm:text-sm flex items-center gap-2 hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
                    onClick={() => setSubmitStatus("idle")}
                    type="button"
                  >
                    <MaterialIcon name="edit" className="text-base" />
                    <span>Send Another Message</span>
                  </button>
                </m.div>
              ) : (
                <m.form
                  key="contact-form"
                  className="flex-1 flex flex-col space-y-5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  noValidate
                  onSubmit={handleSubmit(onSubmit)}
                >
                  {/* Hidden spam honeypot (ignored by password/profile autofill & Grammarly) */}
                  <input
                    suppressHydrationWarning
                    aria-hidden="true"
                    autoComplete="new-password"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    data-gramm="false"
                    data-lpignore="true"
                    tabIndex={-1}
                    type="text"
                    style={{
                      position: "absolute",
                      left: "-9999px",
                      width: "1px",
                      height: "1px",
                      opacity: 0,
                      pointerEvents: "none",
                    }}
                    {...register("sk_hp_token")}
                  />

                  <div>
                    <label
                      className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 font-label"
                      htmlFor="name"
                    >
                      Your Name
                    </label>
                    <input
                      suppressHydrationWarning
                      className="w-full h-12 px-4 rounded-xl bg-surface text-on-surface placeholder:text-outline shadow-inner focus:outline-none focus:ring-1 focus:ring-tertiary text-sm"
                      id="name"
                      placeholder="Dheeraj Tolani"
                      type="text"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="text-xs text-error mt-1.5 font-medium">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 font-label"
                      htmlFor="email"
                    >
                      Email Address
                    </label>
                    <input
                      suppressHydrationWarning
                      className="w-full h-12 px-4 rounded-xl bg-surface text-on-surface placeholder:text-outline shadow-inner focus:outline-none focus:ring-1 focus:ring-tertiary text-sm"
                      id="email"
                      placeholder="your.name@domain.com"
                      type="email"
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="text-xs text-error mt-1.5 font-medium">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 font-label"
                      htmlFor="subject"
                    >
                      Subject
                    </label>
                    <input
                      suppressHydrationWarning
                      className="w-full h-12 px-4 rounded-xl bg-surface text-on-surface placeholder:text-outline shadow-inner focus:outline-none focus:ring-1 focus:ring-tertiary text-sm"
                      id="subject"
                      placeholder="Project Inquiry / Job Opportunity"
                      type="text"
                      {...register("subject")}
                    />
                    {errors.subject && (
                      <p className="text-xs text-error mt-1.5 font-medium">
                        {errors.subject.message}
                      </p>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col">
                    <label
                      className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-2 font-label"
                      htmlFor="message"
                    >
                      Project Details
                    </label>
                    <textarea
                      suppressHydrationWarning
                      className="w-full flex-1 min-h-[185px] p-4 rounded-xl bg-surface text-on-surface placeholder:text-outline shadow-inner focus:outline-none focus:ring-1 focus:ring-tertiary text-sm resize-none"
                      id="message"
                      placeholder="Tell me about your timeline, scope, and objectives..."
                      rows={7}
                      {...register("message")}
                    />
                    {errors.message && (
                      <p className="text-xs text-error mt-1.5 font-medium">
                        {errors.message.message}
                      </p>
                    )}
                  </div>

                  {cooldownRemainingSec > 0 && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-xl neu-inset bg-surface px-4 py-3 text-xs text-tertiary font-medium flex items-center justify-between gap-2"
                    >
                      <span>
                        Rate limit cooldown active. Please wait{" "}
                        <span className="font-mono font-semibold">
                          {formatCooldownTime(cooldownRemainingSec)}
                        </span>{" "}
                        before sending another message.
                      </span>
                    </div>
                  )}

                  <button
                    suppressHydrationWarning
                    className={`neu-raised-fab w-full h-12 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 group bg-tertiary text-on-tertiary ${
                      submitStatus === "sending" || cooldownRemainingSec > 0
                        ? "opacity-60 cursor-not-allowed"
                        : "cursor-pointer hover:bg-tertiary-container hover:text-on-tertiary-container"
                    }`}
                    disabled={
                      submitStatus === "sending" || cooldownRemainingSec > 0
                    }
                    type="submit"
                  >
                    {submitStatus === "sending" ? (
                      <>
                        <MaterialIcon name="sync" className="animate-spin text-lg" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Message</span>
                        <MaterialIcon
                          name="rocket_launch"
                          className="text-lg group-hover:translate-x-1 transition-transform"
                        />
                      </>
                    )}
                  </button>

                  {submitStatus === "error" && serverError && (
                    <div className="p-3 rounded-xl bg-error-container text-xs text-center text-on-error-container font-medium">
                      {serverError}
                    </div>
                  )}
                </m.form>
              )}
            </AnimatePresence>
          </m.div>

          {/* Right: "How We'll Work Together" 3-Step Timeline Card (matches About & Services) */}
          <m.div
            className="lg:col-span-5 neu-raised p-5 sm:p-8 lg:p-10 rounded-3xl bg-surface flex flex-col justify-between relative overflow-hidden"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            {/* Clearly Visible 3D Silk Collaboration Background Illustration */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none select-none overflow-hidden"
            >
              <Image
                alt=""
                className="object-cover object-center opacity-85"
                fill
                sizes="(max-width: 1024px) 92vw, 480px"
                loading="lazy"
                src="/images/contact-collab-bg.jpg"
              />
              {/* Soft airy clay wash to keep header & footer legible */}
              <div className="absolute inset-0 bg-gradient-to-b from-surface/75 via-transparent to-surface/60" />
            </div>

            <div className="relative z-10">
              <h3 className="text-sm font-semibold tracking-wider uppercase text-on-surface flex items-center gap-2">
                <MaterialIcon name="timeline" className="text-tertiary text-base" />
                How We&apos;ll Work Together
              </h3>
              <p className="text-xs sm:text-sm text-on-surface/90 mt-2 leading-relaxed font-medium">
                From your first message to final deployment, here&apos;s what
                happens next.
              </p>
            </div>

            {/* Vertical 3-Step Collaboration Timeline */}
            <div className="relative z-10 pl-6 space-y-5 my-8 flex-1 flex flex-col justify-center">
              <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-tertiary-container/70" />

              {collaborationSteps.map((item, i) => (
                <m.div
                  key={item.step}
                  className="relative group"
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: 0.1 + i * 0.1 }}
                >
                  <div
                    className={`absolute -left-[19px] top-5 w-3 h-3 rounded-full ${item.dotColor} ring-4 ring-surface`}
                  />
                  <div className="neu-raised p-4 rounded-2xl bg-surface/75 backdrop-blur-md flex items-start gap-3.5 group-hover:-translate-y-0.5 transition-transform">
                    <div
                      className={`w-11 h-11 rounded-xl bg-surface/90 shadow-inner flex items-center justify-center ${item.accentText} flex-shrink-0`}
                    >
                      <MaterialIcon name={item.icon} className="text-xl" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                        <span className={`${item.accentText} font-label`}>
                          {item.step}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-container/90 text-on-surface-variant text-[10px]">
                          {item.tag}
                        </span>
                      </div>
                      <h4 className="text-sm font-headline font-semibold text-on-surface mt-1">
                        {item.title}
                      </h4>
                      <p className="text-xs text-on-surface/80 leading-relaxed mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </m.div>
              ))}
            </div>

            <div className="relative z-10 p-3.5 rounded-xl bg-surface/75 backdrop-blur-md shadow-inner flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-on-surface text-center">
              <MaterialIcon name="verified" className="text-sm text-tertiary" />
              <span>Clear communication • Clean code • On-time delivery</span>
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
}

function PaperPlaneIcon() {
  return (
    <svg
      className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[4px_6px_10px_rgba(16,185,129,0.28)]"
      viewBox="0 0 64 64"
      fill="none"
    >
      <path
        d="M56 10L8 29.5L26 36.5L56 10Z"
        fill="#ffffff"
        stroke="#10b981"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M56 10L34.5 54L26 36.5L56 10Z"
        fill="#a7f3d0"
        stroke="#10b981"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M26 36.5L27.5 48L34 40.5"
        fill="#059669"
        stroke="#10b981"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
