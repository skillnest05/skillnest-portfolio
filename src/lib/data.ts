import type { MaterialIconName } from "@/components/ui/MaterialIcon";

// ── Project data (sourced from https://github.com/skillnest05) ──
export interface Project {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  tags: string[];
  liveUrl: string;
  sourceUrl: string;
  previewTheme: "indigo" | "violet" | "emerald";
  previewCodeLabel: string;
  previewMetric: string;
}

export const projects: Project[] = [
  {
    slug: "nexusdesk",
    title: "NexusDesk",
    subtitle: "Support Suite",
    badge: "HELPDESK",
    description:
      "Multi-role helpdesk ticketing and agent queue platform featuring SLA dashboards, analytics reporting, REST endpoints, and Docker deployment.",
    tags: ["PHP", "REST API", "Analytics", "Docker"],
    liveUrl: "https://nexusdesk-production-a035f5e0.up.railway.app",
    sourceUrl: "https://github.com/skillnest05/NexusDesk",
    previewTheme: "emerald",
    previewCodeLabel: "Agent Queue Ops",
    previewMetric: "Docker + PHP",
  },
  {
    slug: "apix",
    title: "APIx Price Index",
    subtitle: "MoSPI PS 26056",
    badge: "FASTAPI",
    description:
      "Real-time airfare Consumer Price Index analytics platform built with FastAPI, SQLAlchemy, NumPy/SciPy econometrics, APScheduler, and Docker.",
    tags: ["FastAPI", "Python", "SQLAlchemy", "Docker"],
    liveUrl: "https://apix-40wb.onrender.com",
    sourceUrl: "https://github.com/skillnest05/ApiX",
    previewTheme: "indigo",
    previewCodeLabel: "CPI 2024 Index",
    previewMetric: "FastAPI + SciPy",
  },
  {
    slug: "mahasetu",
    title: "MahaSetu",
    subtitle: "SIH PS 26129",
    badge: "GOVTECH",
    description:
      "Smart India Hackathon unified interoperability platform linking multi-department civic portals with Next.js, TypeScript, SQLite, and Docker.",
    tags: ["Next.js", "TypeScript", "SQLite", "Docker"],
    liveUrl: "https://mahasetu-bkvu.onrender.com",
    sourceUrl: "https://github.com/skillnest05/Mahasetu",
    previewTheme: "violet",
    previewCodeLabel: "SIH ID 26129",
    previewMetric: "Next.js + Docker",
  },
  {
    slug: "cyborg",
    title: "CYBORG 3D",
    subtitle: "WebGL Showcase",
    badge: "THREE.JS",
    description:
      "Interactive 3D web experience and analytics view driven by Three.js spatial scenes, smooth GSAP timeline choreography, and Vite bundling.",
    tags: ["Three.js", "GSAP", "Vite", "JavaScript"],
    liveUrl: "https://cyborg-five.vercel.app",
    sourceUrl: "https://github.com/skillnest05/CYBORG",
    previewTheme: "indigo",
    previewCodeLabel: "WebGL + GSAP",
    previewMetric: "3D Motion UI",
  },
  {
    slug: "antigenie",
    title: "AntiGenie",
    subtitle: "AI Blueprint & PRD",
    badge: "LOCAL AI",
    description:
      "AI project blueprint and 20-section PRD generator powered by local Ollama models with interactive templates, instant export, and zero rate limits.",
    tags: ["Next.js", "Ollama AI", "PRD Engine", "Vercel"],
    liveUrl: "https://anti-genie.vercel.app",
    sourceUrl: "https://github.com/skillnest05/AntiGenie",
    previewTheme: "emerald",
    previewCodeLabel: "anti-genie.vercel.app",
    previewMetric: "20-Section PRD",
  },
  {
    slug: "essayai",
    title: "EssayAI",
    subtitle: "Semantic NLP",
    badge: "HACKJKLU",
    description:
      "Automated multi-aspect essay evaluation platform pairing deep semantic Python NLP scoring with a FastAPI backend and React + Vite workspace.",
    tags: ["Python NLP", "FastAPI", "React", "Vercel"],
    liveUrl: "https://hackjklu5-0.vercel.app",
    sourceUrl: "https://github.com/skillnest05/Hackjklu5.0",
    previewTheme: "violet",
    previewCodeLabel: "Multi-Aspect AI",
    previewMetric: "React + NLP",
  },
  {
    slug: "lexio",
    title: "Lexio AI",
    subtitle: "Gemini Flash",
    badge: "RAILWAY",
    description:
      "AI email drafting assistant powered by Google Gemini Flash with tone/length presets, session auth, inline draft editor, and draft history.",
    tags: ["PHP", "Gemini AI", "JavaScript", "Docker"],
    liveUrl: "https://lexio-production-bdcb3a97.up.railway.app",
    sourceUrl: "https://github.com/skillnest05/Lexio",
    previewTheme: "indigo",
    previewCodeLabel: "Gemini Flash API",
    previewMetric: "Tone + Auth",
  },
  {
    slug: "skillnest-arcade",
    title: "Commit Runner",
    subtitle: "HTML5 Canvas Game",
    badge: "ARCADE",
    description:
      "60fps HTML5 Canvas endless runner with Web Audio SFX, HMAC-SHA256 anti-cheat scoring, and live GitHub profile README leaderboard sync.",
    tags: ["Next.js", "Canvas API", "TypeScript", "HMAC Auth"],
    liveUrl: "https://skillnest-arcade.vercel.app",
    sourceUrl: "https://github.com/skillnest05/skillnest-arcade",
    previewTheme: "emerald",
    previewCodeLabel: "60fps Canvas + Web Audio",
    previewMetric: "HMAC Verified",
  },
];

// ── Service data ──
export type ServiceKey = "fullstack" | "frontend" | "aiml" | "uiux";

export const services: {
  id: ServiceKey;
  number: string;
  icon: MaterialIconName;
  title: string;
  description: string;
  color: "text-tertiary" | "text-primary";
  accentHex: string;
  deliverables: string[];
  subjectPreset: string;
}[] = [
  {
    id: "fullstack",
    number: "01",
    icon: "developer_mode",
    title: "Full-Stack Web Development",
    description:
      "End-to-end web applications built with the MERN stack, Next.js, FastAPI, and PHP. From database architecture and REST APIs to responsive frontends, I handle the full delivery pipeline.",
    color: "text-tertiary",
    accentHex: "#7c3aed",
    deliverables: ["MERN & Next.js", "REST / FastAPI", "Cloud Deploy"],
    subjectPreset: "Inquiry: Full-Stack Web Development",
  },
  {
    id: "frontend",
    number: "02",
    icon: "devices",
    title: "Frontend Development",
    description:
      "Modern, accessible, and high-performance user interfaces crafted using React 19, Next.js, TypeScript, and Tailwind CSS — complete with responsive layouts and interactive 3D/motion polish.",
    color: "text-primary",
    accentHex: "#6366f1",
    deliverables: ["React & TypeScript", "Responsive UI", "Core Web Vitals"],
    subjectPreset: "Inquiry: Frontend Development",
  },
  {
    id: "aiml",
    number: "03",
    icon: "smart_toy",
    title: "AI/ML Integration",
    description:
      "Infuse intelligent capabilities into your web apps — Gemini & OpenAI workflows, explainable ML scoring (XGBoost/SHAP), semantic NLP evaluators, and automated data pipelines.",
    color: "text-tertiary",
    accentHex: "#7c3aed",
    deliverables: ["Gemini & OpenAI", "Python ML / XAI", "Workflow APIs"],
    subjectPreset: "Inquiry: AI/ML Integration",
  },
  {
    id: "uiux",
    number: "04",
    icon: "draw",
    title: "UI/UX Design to Code",
    description:
      "Faithfully translating Figma designs into clean, component-driven, maintainable production code with pixel-perfect responsiveness and high Lighthouse performance scores.",
    color: "text-primary",
    accentHex: "#6366f1",
    deliverables: ["Figma to React", "Design Tokens", "Framer Motion"],
    subjectPreset: "Inquiry: UI/UX Design to Code",
  },
];

// ── CV / Resume Link ──
export const CV_URL: string = "/cv.pdf";

// ── Milestones for the About timeline ──
export interface Milestone {
  year: string;
  label: string;
  title: string;
  description: string;
  dotColor: string;
  yearColor: string;
}

export const milestones: Milestone[] = [
  {
    year: "2024",
    label: "Certification",
    title: "Completed MERN Stack Course at WsCube Tech",
    description:
      "Mastered scalable full-stack web architecture, React component lifecycles, Express middleware, MongoDB indexing, and Node performance.",
    dotColor: "bg-primary",
    yearColor: "text-primary",
  },
  {
    year: "2024",
    label: "Branding",
    title: "Launched SKILLNEST Platform",
    description:
      "Created personal brand and modular portfolio platform for freelance initiatives, open-source ventures, and tech mentoring.",
    dotColor: "bg-tertiary",
    yearColor: "text-tertiary",
  },
  {
    year: "2025 — Present",
    label: "Academic",
    title: "Started B.Tech in CSE (Artificial Intelligence)",
    description:
      "Building deep foundations in data structures, algorithms, machine learning models, and neural computation.",
    dotColor: "bg-primary",
    yearColor: "text-primary",
  },
  {
    year: "2025 • Current",
    label: "Production",
    title: "Shipping Full-Stack Apps & AI Systems",
    description:
      "Delivering production web apps across Next.js, React 19, FastAPI, AI workflows, and Dockerized cloud deployments.",
    dotColor: "bg-emerald-500",
    yearColor: "text-emerald-600",
  },
];

// ── Certificates for the About section ──
export interface Certificate {
  id: string;
  title: string;
  issuer: string;
  date: string;
  category: string;
  icon: MaterialIconName;
  accentColor: string;
  credentialId?: string;
  verifyUrl?: string;
  skills: string[];
  summary: string;
  pathname?: string;
  fileUrl?: string;
  downloadUrl?: string;
  contentType?: string;
  fileType?: "image" | "pdf";
  size?: number;
}

export const certificates: Certificate[] = [
  {
    id: "scrum-digital-php-internship",
    title: "Web Application Development with PHP (AI-Integrated)",
    issuer: "Scrum Digital Pvt. Ltd., Jaipur",
    date: "Jul 2026",
    category: "Internship",
    icon: "code_blocks",
    accentColor: "text-primary",
    credentialId: "SDPL/SKIT/FSD/2026/0113",
    verifyUrl: "https://scrumdigital.com/c/v/F5ADE32DA740",
    skills: ["PHP", "MySQL", "AI-Assisted Web", "NexusDesk"],
    summary:
      "Completed professional internship & training (26 Jun – 11 Jul 2026) at Scrum Digital Pvt. Ltd. covering PHP full-stack web development and built NexusDesk.",
  },
  {
    id: "wscube-mern-fullstack",
    title: "7 Months MERN Stack Web Development (Grade A+)",
    issuer: "WsCube Tech, Jaipur",
    date: "Feb 2025",
    category: "Full-Stack",
    icon: "developer_mode",
    accentColor: "text-tertiary",
    credentialId: "WS/2025/WSJP/29490",
    verifyUrl: "https://www.wscubetech.com/verify-certificate",
    skills: ["MongoDB", "Express.js", "React", "Node.js"],
    summary:
      "Completed 7 months of intensive MERN Stack Web Development (Jun 2024 – Jan 2025) with Grade A+ at WsCube Tech, Jaipur.",
  },
  {
    id: "nxtwave-openai-genai",
    title: "Generative AI Mastery Workshop",
    issuer: "OpenAI Academy × NxtWave",
    date: "Sep 2025",
    category: "AI & ML",
    icon: "smart_toy",
    accentColor: "text-tertiary",
    skills: ["Generative AI", "LLMs", "Prompt Workflows"],
    summary:
      "Completed the Generative AI Mastery Workshop under India's Biggest GenAI Buildathon with the OpenAI Academy learning community.",
  },
  {
    id: "upes-isro-space-olympiad-2026",
    title: "International Astronomy & Space Olympiad (Rank 62)",
    issuer: "UPES Infinity Space Club • ISRO Tutor & AIAA",
    date: "Jan 2026",
    category: "Competitions",
    icon: "rocket_launch",
    accentColor: "text-primary",
    skills: ["Rank 62", "Space Olympiad", "Analytical Thinking"],
    summary:
      "Awarded Certificate of Merit for achieving Rank 62 in the International Astronomy & Space Olympiad 2026 (24–26 Jan 2026) affiliated with AIAA & ISRO Space Tutor.",
  },
  {
    id: "hackingly-house-of-hack",
    title: "House of Hack (Edition-II) — 24h Cloud Hackathon",
    issuer: "Hackingly • J Startup House, Jaipur",
    date: "Sep 2025",
    category: "Hackathons",
    icon: "cloud_done",
    accentColor: "text-primary",
    credentialId: "HEEPT25-0000572",
    skills: ["Cloud Theme", "24h Hackathon", "Team Code Hustlers"],
    summary:
      "Competed with team Code Hustlers in the 24-hour Cloud-themed House of Hack Edition-II hackathon at J Startup House, Jaipur.",
  },
  {
    id: "sih-2025-prelims",
    title: "Smart India Hackathon 2025 — Appreciation",
    issuer: "SKIT Jaipur • MoE Innovation Cell & AICTE",
    date: "Sep 2025",
    category: "Hackathons",
    icon: "psychology",
    accentColor: "text-emerald-600",
    skills: ["SIH 2025", "Civic Tech", "Innovation"],
    summary:
      "Certificate of Appreciation for participating in the Smart India Hackathon 2025 Preliminary Round hosted at SKIT Jaipur.",
  },
  {
    id: "skit-eca-president-2026",
    title: "ECA Cell Coordinating Appreciation (President – AI Branch)",
    issuer: "SKIT Jaipur • Extra Curricular Activities Cell",
    date: "2026",
    category: "Leadership",
    icon: "workspace_premium",
    accentColor: "text-emerald-600",
    skills: ["President (AI)", "Event Coordination", "Leadership"],
    summary:
      "Certificate of Appreciation from SKIT Jaipur ECA Cell recognizing coordination & leadership as AI Branch President during the 2026–27 odd semester.",
  },
  {
    id: "skit-ideation-workshop-2026",
    title: "5-Day Workshop Coordinator — Ideation & Presentation",
    issuer: "SKIT Jaipur • Department of English",
    date: "Oct 2026",
    category: "Leadership",
    icon: "forum",
    accentColor: "text-tertiary",
    skills: ["Workshop Coordination", "Communication", "Presentation"],
    summary:
      "Certificate of Recognition for coordinating the 5-day workshop on Ideation & Presentation: Enhancing Communication Skills (26–30 Oct 2026) at SKIT Jaipur.",
  },
  {
    id: "iitj-quantopia",
    title: "Quantopia Competition — IIT Jodhpur",
    issuer: "IIT Jodhpur • Unstop",
    date: "Jan 2026",
    category: "Competitions",
    icon: "dataset",
    accentColor: "text-primary",
    skills: ["Quantitative Analysis", "Problem Solving", "IIT Jodhpur"],
    summary:
      "Represented SKIT Jaipur in Quantopia, organized by the Indian Institute of Technology (IIT) Jodhpur via Unstop.",
  },
  {
    id: "unstop-nation-building-2026",
    title: "NationBuilding Case Study Competition 2026",
    issuer: "Unstop • Nation With NaMo",
    date: "Jan 2026",
    category: "Competitions",
    icon: "devices",
    accentColor: "text-tertiary",
    skills: ["Case Study", "Strategy", "Analytical Thinking"],
    summary:
      "Participated in the Online Quiz Round of the NationBuilding Case Study Competition 2026 on Unstop.",
  },
];

// ── Skills data (mapped to verified technologies across github.com/skillnest05) ──
export type OrbitId = "inner" | "middle" | "outer";

export const skillCategories: {
  orbitId: OrbitId;
  icon: MaterialIconName;
  iconColor: string;
  title: string;
  subtitle: string;
  skills: { name: string; highlight: boolean }[];
}[] = [
  {
    orbitId: "inner",
    icon: "devices",
    iconColor: "text-tertiary",
    title: "Frontend & Interactive UI",
    subtitle: "NexIDE • MahaSetu • CYBORG",
    skills: [
      { name: "React 19", highlight: false },
      { name: "Next.js", highlight: false },
      { name: "TypeScript", highlight: false },
      { name: "Tailwind CSS", highlight: false },
      { name: "Three.js & GSAP", highlight: true },
    ],
  },
  {
    orbitId: "middle",
    icon: "dataset",
    iconColor: "text-primary",
    title: "Backend & Databases",
    subtitle: "APIx • Lexio • NexusDesk",
    skills: [
      { name: "Node.js & Express", highlight: false },
      { name: "FastAPI", highlight: false },
      { name: "PHP", highlight: false },
      { name: "Supabase Postgres", highlight: false },
      { name: "SQLite / SQLAlchemy", highlight: true },
    ],
  },
  {
    orbitId: "outer",
    icon: "psychology",
    iconColor: "text-emerald-600",
    title: "AI / ML & Cloud Infra",
    subtitle: "FraudGuard • EssayAI • Vercel",
    skills: [
      { name: "Python ML / NLP", highlight: false },
      { name: "Google Gemini AI", highlight: false },
      { name: "XGBoost & SHAP", highlight: false },
      { name: "Docker Containers", highlight: false },
      { name: "Vercel, Railway & Render", highlight: true },
    ],
  },
];

export interface SolarPlanet {
  id: string;
  label: string;
  title: string;
  role: string;
  angleDeg: number;
  textColor?: string;
  isEmoji?: boolean;
}

export interface SolarOrbit {
  id: OrbitId;
  name: string;
  themeLabel: string;
  color: string;
  durationSec: number;
  direction: 1 | -1; // 1 = clockwise, -1 = counter-clockwise
  planets: SolarPlanet[];
}

// ── Planetary Solar System Orbits around <MERN/> Core Sun ──
export const solarOrbits: SolarOrbit[] = [
  {
    id: "outer",
    name: "Outer Orbit",
    themeLabel: "AI / ML & Cloud",
    color: "#059669",
    durationSec: 78,
    direction: 1,
    planets: [
      { id: "py", label: "Py", title: "Python ML / NLP", role: "APIx & EssayAI", angleDeg: 10, textColor: "text-emerald-700" },
      { id: "ml", label: "ML", title: "XGBoost & Neural ML", role: "Scoring & Local Ollama", angleDeg: 100, textColor: "text-tertiary" },
      { id: "dk", label: "Dk", title: "Docker", role: "MahaSetu, APIx & Desk", angleDeg: 190, textColor: "text-primary" },
      { id: "cld", label: "Cld", title: "Vercel & Railway", role: "Blob CDN & Hosting", angleDeg: 280, textColor: "text-emerald-700" },
    ],
  },
  {
    id: "middle",
    name: "Middle Orbit",
    themeLabel: "Backend & Data",
    color: "#6366f1",
    durationSec: 50,
    direction: -1,
    planets: [
      { id: "node", label: "NJ", title: "Node & Express", role: "APIs & Realtime", angleDeg: 35, textColor: "text-emerald-600" },
      { id: "fapi", label: "FA", title: "FastAPI", role: "APIx & EssayAI", angleDeg: 125, textColor: "text-primary" },
      { id: "php", label: "PHP", title: "PHP Services", role: "Lexio & NexusDesk", angleDeg: 215, textColor: "text-tertiary" },
      { id: "sql", label: "SQL", title: "Postgres & SQLite", role: "Supabase & SQLAlchemy", angleDeg: 305, textColor: "text-on-surface" },
    ],
  },
  {
    id: "inner",
    name: "Inner Orbit",
    themeLabel: "Frontend & UI",
    color: "#7c3aed",
    durationSec: 30,
    direction: 1,
    planets: [
      { id: "react", label: "⚛️", title: "React 19", role: "NexIDE & SKILLNEST", angleDeg: 0, isEmoji: true },
      { id: "nxt", label: "NXT", title: "Next.js", role: "MahaSetu & AntiGenie", angleDeg: 90, textColor: "text-on-surface" },
      { id: "ts", label: "TS", title: "TypeScript", role: "Type-Safe Systems", angleDeg: 180, textColor: "text-primary" },
      { id: "tw", label: "3D", title: "Tailwind & Three.js", role: "CYBORG & Silk UI", angleDeg: 270, textColor: "text-tertiary" },
    ],
  },
];

// ── Social links ──
export const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/skillnest05",
    icon: "github" as const,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/dheeraj-tolani-643a00322/",
    icon: "linkedin" as const,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/_.skillnest._/",
    icon: "instagram" as const,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/channel/UCtETj97Hh7Vp1ZRb11MBg7w",
    icon: "youtube" as const,
  },
  {
    label: "Threads",
    href: "https://www.threads.com/@_.skillnest._",
    icon: "threads" as const,
  },
  {
    label: "Twitter",
    href: "https://x.com/_SKILLNEST_",
    icon: "twitter" as const,
  },
];

// ── Nav links ──
export const navLinks = [
  { label: "Home", href: "#home", path: "portfolio-home" },
  { label: "About", href: "#about", path: "about" },
  { label: "Skills", href: "#skills", path: "skills" },
  { label: "Projects", href: "#projects", path: "projects" },
  { label: "Services", href: "#services", path: "services" },
  { label: "Contact", href: "#contact", path: "contact" },
];
