import { useId } from "react";

interface SkillnestLogoProps {
  size?: "md" | "sm";
}

/**
 * Pure-vector SKILLNEST brand mark crafted from the Canva isometric
 * hexagonal S-N ribbon emblem paired with slate + indigo-violet typography.
 */
export default function SkillnestLogo({ size = "md" }: SkillnestLogoProps) {
  const uid = useId();
  const topId = `${uid}-indigo-top`;
  const midId = `${uid}-violet-mid`;
  const capId = `${uid}-indigo-cap`;
  const isSmall = size === "sm";

  return (
    <div className={`inline-flex items-center select-none ${isSmall ? "gap-2" : "gap-2.5"}`}>
      <span
        className={`inline-flex items-center justify-center shrink-0 ${
          isSmall ? "w-6 h-[28px]" : "w-8 h-[37px] sm:w-9 sm:h-[41px]"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 100 115.2"
          fill="none"
          className="w-full h-full block drop-shadow-[0_2px_6px_rgba(69,65,234,0.18)]"
        >
          <defs>
            <linearGradient
              id={topId}
              x1="0"
              y1="0"
              x2="100"
              y2="62"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4440ec" />
              <stop offset="100%" stopColor="#4841f0" />
            </linearGradient>
            <linearGradient
              id={midId}
              x1="0"
              y1="44"
              x2="73"
              y2="115"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#8046eb" />
              <stop offset="100%" stopColor="#763ae8" />
            </linearGradient>
            <linearGradient
              id={capId}
              x1="57"
              y1="78"
              x2="73"
              y2="102"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#5d42f0" />
              <stop offset="100%" stopColor="#4b3ce8" />
            </linearGradient>
          </defs>
          <polygon
            fill={`url(#${topId})`}
            points="50,0 100,29.1 100,62.4 83.8,52.8 83.8,39.2 50,19.3 15.9,39.4 15.9,43.8 0,52.9 0,29.1"
          />
          <polygon
            fill={`url(#${midId})`}
            points="0,52.9 15.9,43.8 72.3,77.7 57.2,88.0"
          />
          <polygon
            fill={`url(#${capId})`}
            points="57.2,88.0 72.3,77.7 72.3,102.4 57.2,91.8"
          />
          <polygon
            fill={`url(#${midId})`}
            points="0,63.0 15.9,72.1 15.9,88.1 57.2,111.7 50.8,115.2 0,85.4"
          />
          <polygon
            fill="#282d3a"
            points="15.9,72.1 27.3,78.7 53.0,93.7 57.2,91.4 57.2,91.8 72.3,102.4 57.2,111.7 15.9,88.1"
          />
          <polygon
            fill="#282d3a"
            points="27.3,45.0 50.0,31.9 100,62.4 100,106.7 83.8,97.0 83.8,72.2 50.0,51.4 42.2,55.5 27.3,46.0"
          />
        </svg>
      </span>

      <div className="inline-flex items-baseline">
        <span
          className={`font-headline font-bold tracking-[0.01em] leading-none text-[#282d3a] ${
            isSmall ? "text-base" : "text-[17px] sm:text-[19px]"
          }`}
        >
          SKILL
        </span>
        <span
          className={`font-headline font-bold tracking-[0.01em] leading-none bg-gradient-to-r from-[#4541ea] to-[#6e41e8] bg-clip-text text-transparent ${
            isSmall ? "text-base" : "text-[17px] sm:text-[19px]"
          }`}
        >
          NEST
        </span>
      </div>
    </div>
  );
}
