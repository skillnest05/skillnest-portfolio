"use client";

import { useState } from "react";
import { m } from "framer-motion";
import { services } from "@/lib/data";
import MaterialIcon from "@/components/ui/MaterialIcon";

function ServiceCard({
  service,
  index,
}: {
  service: (typeof services)[number];
  index: number;
}) {
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 5, ry: nx * 5 });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 0, ry: 0 });
  };

  const handleRequestService = () => {
    window.dispatchEvent(
      new CustomEvent("skillnest:select-service", {
        detail: { subject: service.subjectPreset },
      })
    );
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <m.div
      style={{ perspective: "900px" }}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <m.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          y: hovered ? -6 : 0,
        }}
        transition={{ type: "spring", stiffness: 220, damping: 22 }}
        className="h-full rounded-3xl bg-surface p-5 sm:p-7 lg:p-8 flex flex-col justify-between transition-shadow duration-300"
        style={{
          transformStyle: "preserve-3d",
          boxShadow: hovered
            ? `0 18px 34px ${service.accentHex}1f, 8px 8px 16px rgba(0,0,0,0.09), -8px -8px 16px rgba(255,255,255,0.75)`
            : "6px 6px 12px rgba(0,0,0,0.08), -6px -6px 12px rgba(255,255,255,0.6)",
        }}
      >
        <div>
          {/* Top Row: Inset Icon Well + Step Number */}
          <div className="flex items-start justify-between mb-6">
            <div
              className={`w-14 h-14 rounded-2xl bg-surface shadow-inner flex items-center justify-center ${service.color} transition-transform duration-300 ${
                hovered ? "scale-105" : ""
              }`}
            >
              <MaterialIcon name={service.icon} className="text-3xl" />
            </div>
            <span className="px-3 py-1 rounded-full bg-surface shadow-inner font-mono text-[11px] font-semibold text-outline">
              {service.number}
            </span>
          </div>

          <h3 className="font-headline font-bold text-xl text-on-surface">
            {service.title}
          </h3>

          <p className="text-sm text-on-surface-variant leading-relaxed mt-3">
            {service.description}
          </p>

          {/* Key Deliverable Chips */}
          <div className="flex flex-wrap gap-2 mt-5">
            {service.deliverables.map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-lg bg-surface-container text-on-surface text-[11px] font-mono font-medium"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Smart CTA -> Scrolls to Contact and pre-fills Subject */}
        <div className="pt-6 mt-6">
          <button
            suppressHydrationWarning
            type="button"
            onClick={handleRequestService}
            className={`neu-raised px-5 py-2.5 rounded-xl bg-surface inline-flex items-center gap-2 text-xs sm:text-sm font-semibold ${service.color} hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer group`}
          >
            <span>Request Service</span>
            <MaterialIcon
              name="arrow_forward"
              className="text-base transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>
      </m.div>
    </m.div>
  );
}

export default function Services() {
  return (
    <section
      className="below-fold-section py-20 sm:py-24 px-4 sm:px-6 lg:px-12 relative z-10"
      id="services"
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center text-center">
        <span className="text-xs font-bold tracking-[0.25em] text-tertiary font-label uppercase">
          Services
        </span>
        <h2 className="text-3xl sm:text-4xl font-headline font-bold text-on-surface mt-1">
          What I Can Do For You
        </h2>
        <p className="text-sm sm:text-base text-on-surface-variant max-w-lg mt-2">
          Turning your complex ideas into functional, beautifully molded digital
          products.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 w-full mt-10 sm:mt-12 text-left">
          {services.map((service, i) => (
            <ServiceCard key={service.id} index={i} service={service} />
          ))}
        </div>
      </div>
    </section>
  );
}
