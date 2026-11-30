"use client";

export function TechPlanetIcon({
  id,
  className = "w-5 h-5",
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    /* 1. React Atom */
    case "react":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#06b6d4" />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.2"
            stroke="#06b6d4"
            strokeWidth="1.5"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.2"
            transform="rotate(60 12 12)"
            stroke="#06b6d4"
            strokeWidth="1.5"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.2"
            transform="rotate(120 12 12)"
            stroke="#06b6d4"
            strokeWidth="1.5"
          />
        </svg>
      );

    /* 2. Next.js Ring + N */
    case "nxt":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#18181b" />
          <path
            d="M8.5 16V8L17 18.2M15.5 8V13"
            stroke="#ffffff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 3. TypeScript Braces + Type Shield */
    case "ts":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#2563eb" />
          <path
            d="M9.5 8C8.3 8 7.8 8.6 7.8 9.6V10.7C7.8 11.4 7.3 11.8 6.6 12C7.3 12.2 7.8 12.6 7.8 13.3V14.4C7.8 15.4 8.3 16 9.5 16M14.5 8C15.7 8 16.2 8.6 16.2 9.6V10.7C16.2 11.4 16.7 11.8 17.4 12C16.7 12.2 16.2 12.6 16.2 13.3V14.4C16.2 15.4 15.7 16 14.5 16"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="1.2" fill="#ffffff" />
        </svg>
      );

    /* 4. Tailwind + Three.js 3D Cube */
    case "tw":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L20.2 7.25V16.75L12 21.5L3.8 16.75V7.25L12 2.5Z"
            stroke="#7c3aed"
            strokeWidth="1.75"
            strokeLinejoin="round"
            fill="#7c3aed"
            fillOpacity="0.12"
          />
          <path
            d="M3.8 7.25L12 12L20.2 7.25M12 12V21.5"
            stroke="#7c3aed"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 5. Node.js Hexagon */
    case "node":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
            fill="#16a34a"
            fillOpacity="0.16"
            stroke="#16a34a"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M12 7.5L15.8 9.7V14.3L12 16.5L8.2 14.3V9.7L12 7.5Z"
            fill="#16a34a"
          />
        </svg>
      );

    /* 6. FastAPI Lightning Bolt Circle */
    case "fapi":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#059669" />
          <path
            d="M13.2 5.8L7.6 13.1H11.8L10.8 18.2L16.4 10.9H12.2L13.2 5.8Z"
            fill="#ffffff"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 7. PHP Server Script Chevrons */
    case "php":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="2.5"
            y="4.5"
            width="19"
            height="15"
            rx="4"
            fill="#6366f1"
            fillOpacity="0.14"
            stroke="#6366f1"
            strokeWidth="1.7"
          />
          <path
            d="M8.5 9.5L5.8 12L8.5 14.5M15.5 9.5L18.2 12L15.5 14.5M13.2 8.5L10.8 15.5"
            stroke="#6366f1"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    /* 8. Postgres & SQLite Database Cylinder */
    case "sql":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse
            cx="12"
            cy="6.2"
            rx="7.5"
            ry="2.8"
            fill="#3b82f6"
            fillOpacity="0.18"
            stroke="#2563eb"
            strokeWidth="1.7"
          />
          <path
            d="M4.5 6.2V12C4.5 13.55 7.86 14.8 12 14.8C16.14 14.8 19.5 13.55 19.5 12V6.2"
            stroke="#2563eb"
            strokeWidth="1.7"
          />
          <path
            d="M4.5 12V17.8C4.5 19.35 7.86 20.6 12 20.6C16.14 20.6 19.5 19.35 19.5 17.8V12"
            stroke="#2563eb"
            strokeWidth="1.7"
          />
        </svg>
      );

    /* 9. Python Dual Snakes Emblem */
    case "py":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M11.9 3C8.7 3 8.9 4.4 8.9 4.4V6.6H12V7.3H7.4C7.4 7.3 4.5 7 4.5 10.7C4.5 14.4 7 14.2 7 14.2H8.5V12.3C8.5 12.3 8.4 9.8 11 9.8H14.5C14.5 9.8 16.5 9.8 16.5 7.9V4.8C16.5 4.8 16.8 3 11.9 3Z"
            fill="#3776ab"
          />
          <circle cx="10.4" cy="4.9" r="0.8" fill="#ffffff" />
          <path
            d="M12.1 21C15.3 21 15.1 19.6 15.1 19.6V17.4H12V16.7H16.6C16.6 16.7 19.5 17 19.5 13.3C19.5 9.6 17 9.8 17 9.8H15.5V11.7C15.5 11.7 15.6 14.2 13 14.2H9.5C9.5 14.2 7.5 14.2 7.5 16.1V19.2C7.5 19.2 7.2 21 12.1 21Z"
            fill="#eab308"
          />
          <circle cx="13.6" cy="19.1" r="0.8" fill="#ffffff" />
        </svg>
      );

    /* 10. Neural Network / XGBoost ML Graph */
    case "ml":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5.5 6.5L12 9L18.5 12M5.5 12L12 9M5.5 12L12 15L18.5 12M5.5 17.5L12 15"
            stroke="#10b981"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="5.5" cy="6.5" r="2" fill="#059669" />
          <circle cx="5.5" cy="12" r="2" fill="#059669" />
          <circle cx="5.5" cy="17.5" r="2" fill="#059669" />
          <circle cx="12" cy="9" r="2.1" fill="#7c3aed" />
          <circle cx="12" cy="15" r="2.1" fill="#7c3aed" />
          <circle cx="18.5" cy="12" r="2.4" fill="#059669" />
        </svg>
      );

    /* 11. Docker Containers Ship */
    case "dk":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="6" y="8" width="2.8" height="2.6" rx="0.4" fill="#0284c7" />
          <rect x="9.5" y="8" width="2.8" height="2.6" rx="0.4" fill="#0284c7" />
          <rect x="13" y="8" width="2.8" height="2.6" rx="0.4" fill="#0284c7" />
          <rect x="9.5" y="4.8" width="2.8" height="2.6" rx="0.4" fill="#0ea5e9" />
          <rect x="13" y="4.8" width="2.8" height="2.6" rx="0.4" fill="#0ea5e9" />
          <path
            d="M3.2 12.3H17.6C18.3 12.3 19.2 11.7 19.8 10.8C20.5 11.6 20.8 12.7 20.5 13.7C19.6 16.9 16.5 19.2 11.5 19.2C6.4 19.2 3.2 16.4 3.2 12.3Z"
            fill="#0284c7"
          />
          <circle cx="15.8" cy="14.7" r="0.7" fill="#ffffff" />
        </svg>
      );

    /* 12. Cloud & Vercel Delta Prism */
    case "cld":
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M7 18.5H17.2C19.6 18.5 21.5 16.6 21.5 14.3C21.5 12.2 19.9 10.4 17.8 10.2C17.1 6.9 14.2 4.5 10.8 4.5C6.9 4.5 3.8 7.6 3.8 11.4C3.8 11.7 3.8 12 3.9 12.2C2.8 12.8 2 14 2 15.3C2 17.1 3.5 18.5 5.4 18.5H7Z"
            fill="#059669"
            fillOpacity="0.16"
            stroke="#059669"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 9.5L15.4 15.3H8.6L12 9.5Z" fill="#059669" />
        </svg>
      );
  }
}
