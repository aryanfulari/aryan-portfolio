export interface SocialLink {
  label: "GitHub" | "LinkedIn" | "X / Twitter";
  handle: string;
  href: string;
}

export interface CoreStat {
  value: string;
  label: string;
}

export interface AchievementStat {
  value: string;
  label: string;
  href?: string;
  external?: boolean;
}

export interface ProjectItem {
  id: string;
  code: string;
  title: string;
  event: string;
  stack: string[];
  description: string;
  href: string;
  certificate?: string;
}

export interface EducationItem {
  institution: string;
  degree: string;
  years?: string;
  grade: string;
  achievements: string[];
}

export interface RoleItem {
  title: string;
  tag: string;
  description: string;
}

export interface SkillGroup {
  category: string;
  skills: string[];
}

export const PORTFOLIO_DATA = {
  name: "Aryan Fulari",
  initials: "AF",
  domain: "aryanfulari.me",
  email: "aryanfulari@gmail.com",
  location: "Pune, Maharashtra, India",
  coordinates: "18.5204° N, 73.8567° E",
  badge: "B.TECH IT · AISSMS IOIT PUNE · NSSC IIT KGP",
  heroSubtitle:
    "Building at the edge of ideas — AI/ML pipelines, full-stack systems, on-chain agent evaluation, and space science.",
  bio: "I'm a second-year B.Tech IT student at AISSMS Institute of Information Technology, Pune, building things at the intersection of AI/ML, full-stack development, and competitive projects. I am passionate about learning, building, and doing whatever intrigues me. I am also interested in astronomy, rockets, and space science.",
  socials: [
    { label: "GitHub", handle: "@aryanfulari", href: "https://github.com/aryanfulari" },
    { label: "LinkedIn", handle: "in/aryan-fulari", href: "https://www.linkedin.com/in/aryan-fulari/" },
    { label: "X / Twitter", handle: "@aryansfulari", href: "https://x.com/aryansfulari" },
  ] as SocialLink[],
  coreStats: [
    { value: "8.43", label: "Current CGPA (FY / 10)" },
    { value: "3", label: "Projects Shipped" },
    { value: "4+", label: "Leadership Roles" },
    { value: "#11", label: "Intl. Space Olympiad" },
  ] as CoreStat[],
  achievementStats: [
    { value: "$200+", label: "Earned in referral incentives — Perplexity AI Campus Ambassador" },
    { value: "500+", label: "Event registrations driven — Infinix Campus Connect" },
    {
      value: "FINALIST",
      label: "Out of 450+ teams — Varithon 2026 (VaariSarthi)",
      href: "/varithon-finalist-certificate.pdf",
      external: true,
    },
    { value: "1", label: "Patent pending — IRIS, Ideathon (AISSMS IOIT)" },
    { value: "3", label: "Projects shipped — view repos below", href: "#projects" },
    { value: "4", label: "Leadership roles held across campus" },
  ] as AchievementStat[],
  projects: [
    {
      id: "01",
      code: "MISSION-01",
      title: "VaariSarthi",
      event: "Varithon MMCOE 2026 · Finalist (450+ teams)",
      stack: ["Flutter", "Firebase", "GPS / Offline SOS"],
      description:
        "GPS-based safety and group-tracking app for pilgrims on the Pandharpur Wari, with offline SOS and a Lost & Found system. Built at Vaarithon — finalist among 450+ teams.",
      href: "https://github.com/aryanfulari/VaariSarthi",
      certificate: "/varithon-finalist-certificate.pdf",
    },
    {
      id: "02",
      code: "MISSION-02",
      title: "Codence",
      event: "Inception Hackathon",
      stack: ["AI / LLM", "Codebase Memory", "Full-Stack"],
      description:
        "An AI-powered codebase memory tool, built to help teams retain context across a project's history. Built at the Inception Hackathon with a team.",
      href: "https://github.com/aryanfulari/Codence",
    },
    {
      id: "03",
      code: "MISSION-03",
      title: "Agent Passport",
      event: "Monad Blitz",
      stack: ["Multi-Agent AI", "Monad Blockchain", "On-Chain Eval"],
      description:
        "A dual-agent system where a Worker Agent completes tasks and a Judge Agent evaluates them, permanently logging scores and feedback on the Monad Blockchain — creating a verifiable, immutable performance record for AI agents. Built at Monad Blitz.",
      href: "https://github.com/aryanfulari/Monad-Lisa",
    },
  ] as ProjectItem[],
  education: [
    {
      institution: "AISSMS Institute of Information Technology",
      degree: "B.Tech, Information Technology",
      years: "2025 — 2029 (Expected)",
      grade: "FY CGPA 8.43 / 10",
      achievements: [
        "Varithon MMCOE 2026 — Finalist (Project: VaariSarthi)",
        "1 Patent Pending (IRIS)",
        "Perplexity AI Campus Partner (Ambassador)",
      ],
    },
    {
      institution: "Jadhavar Arts, Commerce and Science College, Pune",
      degree: "12th — SSC-HSC",
      years: "Higher Secondary",
      grade: "78.83%",
      achievements: ["International Rank 11 — International Space Olympiad 2022"],
    },
    {
      institution: "Tree House High School",
      degree: "10th — ICSE",
      years: "Secondary",
      grade: "94.2%",
      achievements: ["ICSE Distinction — 94.2%"],
    },
  ] as EducationItem[],
  roles: [
    {
      title: "Infinix Campus Connect — Event Main Coordinator",
      tag: "LEADERSHIP",
      description:
        "Led a full-day partnership event with Infinix and Call of Duty Mobile — 500+ registrations, 50+ pieces of social content, and ₹10,000 secured as a goodwill gesture. Biggest event under the current student body's tenure.",
    },
    {
      title: "Perplexity AI — Student Campus Ambassador",
      tag: "AI AMBASSADOR",
      description:
        "Drove student adoption through peer outreach and referral campaigns — $200+ in referral incentives and 40+ completed registrations in the first month alone.",
    },
    {
      title: "DESSA — Event Management Head",
      tag: "DEPARTMENT",
      description:
        "Led event management across multiple department-organized events through a full first year.",
    },
    {
      title: "ACM — Event Management Member",
      tag: "CHAPTER",
      description:
        "Active member across multiple chapter events, plus team member for MUN, Youth Parliament, and Tenet Hack.",
    },
    {
      title: "Training & Placement Office, AISSMS IOIT — Joint Secretary (Innovative Domain)",
      tag: "CAMPUS T&P",
      description: "Anchor and coordinator for T&P-led initiatives and events.",
    },
    {
      title: "Open Source Contributor — OSCI",
      tag: "OPEN SOURCE",
      description: "Contributing to open-source projects through OSCI (Open Source Connect India).",
    },
    {
      title: "NSSC Campus Ambassador — IIT Kharagpur",
      tag: "SPACE SCIENCE",
      description:
        "Campus Ambassador for the National Students' Space Challenge, an initiative by IIT Kharagpur.",
    },
  ] as RoleItem[],
  skillCategories: [
    { category: "Languages", skills: ["Python", "C++", "Java"] },
    { category: "Mobile & Frontend", skills: ["Flutter", "React", "Tailwind CSS"] },
    { category: "Backend & Infra", skills: ["Firebase", "Git", "GitHub"] },
    { category: "AI / ML", skills: ["PyTorch", "NumPy", "scikit-learn"] },
  ] as SkillGroup[],
} as const;
