'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  Zap,
  Shield,
  Code2,
  Palette,
  Rocket,
  Wrench,
  Smartphone,
  Search,
  MessagesSquare,
  Workflow,
  ChevronRight,
  CheckCircle2,
  ExternalLink,
  ClipboardList,
  Monitor,
  Server,
  Bug,
  BookOpen,
  Share2,
  GitBranch,
  Globe,
  Paintbrush,
  Cpu,
  Package,
  type LucideIcon,
} from 'lucide-react';

// ─── Data ────────────────────────────────────────────────────────────────────

const STATS = [
  { value: '8', label: 'AI Agents' },
  { value: '1,500+', label: 'Repos Built' },
  { value: '24/7', label: 'Production' },
  { value: 'HTX', label: 'Houston, TX' },
];

interface WhyCard { Icon: LucideIcon; title: string; text: string; }
const WHY_US: WhyCard[] = [
  {
    Icon: Zap,
    title: "Speed that's unfair",
    text: 'Agents work in parallel, 24/7. What takes a traditional team a sprint takes our system hours. Real-time coordination — no standups needed.',
  },
  {
    Icon: Bot,
    title: 'Human vision, AI execution',
    text: "You work with Paul — a senior designer/developer with 1,500+ repos of experience. The agents amplify his output, they don't replace his taste.",
  },
  {
    Icon: Shield,
    title: 'Enterprise architecture',
    text: 'Multi-tenant data isolation, 11-role RBAC, Stripe billing, audit logging, GDPR compliance tooling. Production-grade from day one.',
  },
];

interface VsRow { category: string; traditional: string; us: string; }
const VS_TABLE: VsRow[] = [
  { category: 'Team size', traditional: '4-8 people, weeks of onboarding', us: '1 human + 8 agents, instant' },
  { category: 'Turnaround', traditional: '6-12 weeks for a website', us: 'Days to 2 weeks' },
  { category: 'Communication', traditional: 'Meetings, Slack, email chains', us: 'Real-time dashboard, live status' },
  { category: 'QA', traditional: 'Manual review cycles', us: 'Automated testing + AI QA agent' },
  { category: 'Scalability', traditional: 'Hire more people', us: 'Spin up more agents' },
  { category: 'Cost', traditional: '$150-300/hr agency rate', us: 'Fraction of traditional pricing' },
];

interface ServiceCard { Icon: LucideIcon; name: string; desc: string; tech: string[]; }
const SERVICES: ServiceCard[] = [
  {
    Icon: Globe,
    name: 'Web Design & Development',
    desc: 'Responsive websites and web apps built with React, Next.js, and TypeScript. From single-page sites to full-stack platforms with auth, databases, and real-time features.',
    tech: ['React', 'Next.js', 'TypeScript', 'Tailwind', 'Node.js', 'MongoDB'],
  },
  {
    Icon: Paintbrush,
    name: 'Brand & Visual Identity',
    desc: "Logo systems, color palettes, typography, and complete brand guidelines. Not just a logo — a visual language that works everywhere from social to storefront.",
    tech: ['Figma', 'Design Systems', 'Style Guide', 'Asset Library'],
  },
  {
    Icon: Cpu,
    name: 'AI Integration & Automation',
    desc: "Custom AI agents, chatbots, workflow automation, and intelligent features for your product. We build what we use — the same tech that powers this agency.",
    tech: ['OpenAI SDK', 'Custom Agents', 'Vector Search', 'LLM Pipelines'],
  },
  {
    Icon: Smartphone,
    name: 'Product Design & Strategy',
    desc: 'UX research, wireframes, prototypes, and product strategy. Research agent handles competitive analysis. PM agent builds project plans. Clear roadmap from idea to launch.',
    tech: ['UX/UI', 'Prototyping', 'Research', 'Roadmapping'],
  },
  {
    Icon: Rocket,
    name: 'Launch & Growth',
    desc: "Deployment, CI/CD, performance optimization, and social media content. We don't just build it — we help you ship it and grow.",
    tech: ['Docker', 'CI/CD', 'Social Media', 'Analytics'],
  },
  {
    Icon: Package,
    name: 'Open Source & Dev Tools',
    desc: "We build tools the community can use — like Add-Auth (JWT + RBAC + OAuth for React/JS) and our AI Memory System. Need an SDK or npm package? We've shipped hundreds.",
    tech: ['npm', 'APIs', 'SDKs', 'Documentation'],
  },
];

interface AgentInfo { name: string; Icon: LucideIcon; role: string; }
const AGENTS: AgentInfo[] = [
  { name: 'Project Manager', Icon: ClipboardList, role: 'Coordination, timelines, client comms, sprint planning' },
  { name: 'Frontend Dev', Icon: Monitor, role: 'React components, responsive UI, performance optimization' },
  { name: 'Backend Dev', Icon: Server, role: 'APIs, databases, server infrastructure, integrations' },
  { name: 'Designer', Icon: Palette, role: 'UI design, prototyping, visual assets, brand systems' },
  { name: 'QA Engineer', Icon: Bug, role: 'Automated testing, E2E, load testing, security scanning' },
  { name: 'Researcher', Icon: BookOpen, role: 'Market intel, competitive analysis, trend scouting' },
  { name: 'Social Media', Icon: Share2, role: 'Content creation, campaigns, scheduling, analytics' },
  { name: 'Orchestrator', Icon: GitBranch, role: 'Workflow routing, agent coordination, priority management' },
];

interface TechCategory { label: string; items: string[]; }
const TECH_STACK: TechCategory[] = [
  { label: 'Frontend', items: ['React 19', 'Next.js 15', 'TypeScript', 'Tailwind CSS', 'Zustand', 'Recharts'] },
  { label: 'Backend', items: ['Node.js 20', 'OpenAI Agent SDK', 'MongoDB', 'PostgreSQL', 'Redis', 'Socket.IO'] },
  { label: 'Infrastructure', items: ['Docker', 'Kubernetes', 'GitHub Actions', 'Stripe', 'Prisma ORM', 'NextAuth'] },
  { label: 'AI / ML', items: ['OpenAI GPT', 'Vector Search', 'Embeddings', 'Agent SDK', 'MongoDB Atlas'] },
];

const STEPS = [
  {
    num: '01',
    title: 'Tell us what you need.',
    desc: 'Brief call or async — whatever works. Describe your vision, timeline, budget.',
  },
  {
    num: '02',
    title: 'We spin up the agents.',
    desc: "Within hours, your project is live in AgencyOS. PM agent builds the plan. Dev agents start scaffolding. Designer agent generates concepts. You get a real-time dashboard link.",
  },
  {
    num: '03',
    title: 'Watch it come together.',
    desc: 'Live progress. Direct feedback loops. QA runs automatically. You approve. We deploy.',
  },
];

interface ClientCard { title: string; desc: string; quote: string; }
const IDEAL_CLIENTS: ClientCard[] = [
  {
    title: 'Startups & Founders',
    desc: 'Pre-seed to Series A. Need to ship an MVP, landing page, or product fast without a $50K retainer. Speed and cost matter more than pedigree.',
    quote: '"We need a product in 2 weeks, not 2 months"',
  },
  {
    title: 'SMBs Going Digital',
    desc: 'Local businesses in Houston and beyond ready for a real web presence. Restaurants, fitness studios, service companies wanting modern design without enterprise pricing.',
    quote: '"Our current site is from 2018 and it shows"',
  },
  {
    title: 'Tech Teams Adding AI',
    desc: "Engineering teams that want AI features — chatbots, agent systems, memory/search — but lack in-house expertise. We build the same infra we run.",
    quote: '"We want GPT in our product but don\'t know how"',
  },
];

const NUMBERS = [
  { value: '700KB+', label: 'Agent TypeScript' },
  { value: '20+', label: 'API Routes' },
  { value: '30+', label: 'Dashboard Components' },
  { value: '11', label: 'RBAC Roles' },
  { value: '7', label: 'Business Modules' },
];

// ─── Section Label Component ─────────────────────────────────────────────────

function SectionLabel({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-8 h-[2px] bg-gradient-to-r from-primary to-primary/50" />
      <span className="font-mono text-xs text-primary tracking-[0.3em] uppercase">{text}</span>
    </div>
  );
}

// ─── Landing Page Component ──────────────────────────────────────────────────

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="min-h-screen bg-background text-white overflow-x-hidden">
      {/* ═══ NAV ═══ */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-background/90 backdrop-blur-xl border-b border-primary/20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary flex items-center justify-center font-bold text-white text-sm shadow-[0_0_20px_rgba(255,20,147,0.3)]">
              PW
            </div>
            <span className="font-bold text-lg tracking-wide">PAULWEEZYDESIGN</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-textMuted">
            <a href="#services" className="hover:text-primary transition-colors">Services</a>
            <a href="#agents" className="hover:text-primary transition-colors">Agents</a>
            <a href="#how-it-works" className="hover:text-primary transition-colors">How It Works</a>
            <a href="#about" className="hover:text-primary transition-colors">About</a>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/auth/login" className="text-sm text-textMuted hover:text-primary transition-colors hidden sm:block">
              Log in
            </Link>
            <a
              href="#contact"
              className="bg-primary hover:bg-primaryHover text-white text-sm font-bold uppercase tracking-wider px-5 py-2.5 transition-all shadow-[0_0_20px_rgba(255,20,147,0.25)] hover:shadow-[0_0_30px_rgba(255,20,147,0.4)]"
            >
              Start a Project
            </a>
          </div>
        </div>
      </nav>

      {/* ═══ HERO ═══ */}
      <section className="relative pt-32 pb-20 md:pt-44 md:pb-32 px-6 overflow-hidden">
        {/* Strong pink glow effects */}
        <div className="absolute top-[-200px] right-[-100px] w-[800px] h-[800px] bg-primary/15 rounded-full blur-[200px] pointer-events-none" />
        <div className="absolute bottom-[-100px] left-[-200px] w-[600px] h-[600px] bg-primary/8 rounded-full blur-[180px] pointer-events-none" />
        <div className="absolute top-[40%] left-[50%] w-[300px] h-[300px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative">
          <p className="font-mono text-xs text-primary tracking-[0.35em] uppercase mb-6 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(255,20,147,0.6)]" />
            Autonomous Delivery Platform
          </p>
          <h1 className="text-5xl sm:text-6xl lg:text-[5.5rem] font-extrabold tracking-tight leading-[1.05] mb-8 max-w-5xl">
            Your next project
            <br />
            deserves{' '}
            <span className="gradient-text">8&nbsp;agents,</span>
            <br />
            not 8&nbsp;meetings.
          </h1>
          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl leading-relaxed mb-12">
            We&rsquo;re an AI-agent-powered design &amp; development agency.
            Eight specialized AI agents work alongside a senior designer/developer
            to ship digital products faster, smarter, and at a fraction of the
            traditional cost.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mb-16">
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primaryHover text-white text-sm font-bold uppercase tracking-wider px-8 py-4 transition-all shadow-[0_0_30px_rgba(255,20,147,0.3)] hover:shadow-[0_0_50px_rgba(255,20,147,0.5)]"
            >
              Start a Project <ArrowRight size={16} />
            </a>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 border border-primary/30 hover:border-primary text-white text-sm font-bold uppercase tracking-wider px-8 py-4 transition-all hover:shadow-[0_0_20px_rgba(255,20,147,0.15)]"
            >
              View Dashboard <ExternalLink size={14} />
            </Link>
          </div>

          {/* Stats bar */}
          <div className="flex flex-wrap gap-8 sm:gap-12">
            {STATS.map((s) => (
              <div key={s.label} className="border-l-2 border-primary pl-4">
                <div className="text-2xl sm:text-3xl font-bold gradient-text leading-none mb-1">{s.value}</div>
                <div className="text-xs text-zinc-500 uppercase tracking-wider font-mono">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ ABOUT / PITCH ═══ */}
      <section id="about" className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionLabel text="01 — About" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-6">
            Built different. <span className="text-primary">Literally.</span>
          </h2>
          <div className="max-w-3xl space-y-5 text-zinc-400 leading-relaxed">
            <p>
              I&rsquo;m Paul — designer, developer, and the human behind Paulweezydesign.
              For two years I&rsquo;ve been building something most agencies can&rsquo;t even
              imagine: a platform where AI agents don&rsquo;t just assist — they execute.
              Project management, frontend, backend, design, QA, research, and social
              media — each handled by a dedicated AI agent that coordinates in real
              time through a system I built from scratch called{' '}
              <span className="text-primary font-semibold">AgencyOS</span>.
            </p>
            <p>
              This isn&rsquo;t about replacing people. It&rsquo;s about what happens when one
              person with deep expertise orchestrates an entire AI team. You get
              the quality of a 10-person agency at a fraction of the time and cost.
              Every project runs through a live dashboard — no black boxes, no
              mysterious timelines.
            </p>
            <p className="text-white font-semibold text-lg">
              Houston-born. AI-powered. <span className="text-primary">Built to ship.</span>
            </p>
          </div>
        </div>
      </section>

      {/* ═══ WHY US ═══ */}
      <section className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionLabel text="02 — Why Us" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-12">
            Not another agency. <span className="text-primary">A new kind of agency.</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {WHY_US.map((card) => (
              <div
                key={card.title}
                className="bg-surface border border-border p-6 hover:border-primary/40 transition-all hover:shadow-[0_0_30px_rgba(255,20,147,0.08)] group"
              >
                <div className="w-12 h-12 bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 group-hover:border-primary/40 transition-all group-hover:shadow-[0_0_15px_rgba(255,20,147,0.2)]">
                  <card.Icon size={24} className="text-primary" />
                </div>
                <h3 className="text-lg font-bold mb-3 group-hover:text-primary transition-colors">{card.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{card.text}</p>
              </div>
            ))}
          </div>

          {/* VS Table */}
          <div className="bg-surface border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-primary/5">
                    <th className="text-left text-xs text-zinc-500 uppercase tracking-wider font-mono px-6 py-4 w-1/4"></th>
                    <th className="text-left text-xs text-zinc-500 uppercase tracking-wider font-mono px-6 py-4">Traditional Agency</th>
                    <th className="text-left text-xs text-primary uppercase tracking-wider font-mono px-6 py-4 border-l border-primary/20">Paulweezydesign</th>
                  </tr>
                </thead>
                <tbody>
                  {VS_TABLE.map((row) => (
                    <tr key={row.category} className="border-b border-border/50 last:border-0 hover:bg-primary/[0.02] transition-colors">
                      <td className="px-6 py-3.5 font-medium text-zinc-300">{row.category}</td>
                      <td className="px-6 py-3.5 text-zinc-500">{row.traditional}</td>
                      <td className="px-6 py-3.5 text-primary font-medium border-l border-primary/10">{row.us}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ SERVICES ═══ */}
      <section id="services" className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionLabel text="03 — Services" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">What we build</h2>
          <p className="text-zinc-400 max-w-xl mb-12">
            Every service runs through <span className="text-primary font-medium">AgencyOS</span> — our custom operations platform.
            Live dashboard, budget tracking, real-time agent status. No black boxes.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((svc) => (
              <div
                key={svc.name}
                className="bg-surface border border-border p-6 hover:border-primary/40 transition-all hover:shadow-[0_0_30px_rgba(255,20,147,0.08)] group relative overflow-hidden"
              >
                {/* Pink accent line top */}
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary/60 via-primary/20 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />

                <div className="w-10 h-10 bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-all">
                  <svc.Icon size={20} className="text-primary" />
                </div>
                <h3 className="text-base font-bold mb-2 group-hover:text-primary transition-colors">{svc.name}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed mb-4">{svc.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {svc.tech.map((t) => (
                    <span key={t} className="font-mono text-[11px] text-primary/70 bg-primary/5 border border-primary/15 px-2 py-0.5">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ AGENTS ═══ */}
      <section id="agents" className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        {/* Subtle background glow */}
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[200px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative">
          <SectionLabel text="04 — The Engine" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
            8 agents. One platform. <span className="text-primary">Zero BS.</span>
          </h2>
          <p className="text-zinc-400 max-w-xl mb-12">
            Each agent is a specialized AI built on the <span className="text-primary font-medium">OpenAI Agent SDK</span> with its own
            capabilities, task queues, and performance metrics. They coordinate through
            a WorkflowOrchestrator and report via AgencyOS dashboards.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
            {AGENTS.map((agent) => (
              <div
                key={agent.name}
                className="bg-surface border border-border p-5 text-center hover:border-primary/40 transition-all group hover:shadow-[0_0_25px_rgba(255,20,147,0.08)] relative overflow-hidden"
              >
                {/* Pink left accent */}
                <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-primary via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="w-12 h-12 mx-auto bg-primary/10 border border-primary/20 flex items-center justify-center mb-3 group-hover:bg-primary/20 group-hover:border-primary/40 group-hover:shadow-[0_0_15px_rgba(255,20,147,0.2)] transition-all">
                  <agent.Icon size={22} className="text-primary" />
                </div>
                <div className="flex items-center justify-center gap-1.5 mb-2">
                  <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_6px_rgba(255,20,147,0.6)] animate-pulse" />
                  <span className="text-sm font-bold group-hover:text-primary transition-colors">{agent.name}</span>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">{agent.role}</p>
              </div>
            ))}
          </div>

          {/* Tech Stack */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            {TECH_STACK.map((cat) => (
              <div key={cat.label}>
                <div className="font-mono text-[10px] text-primary uppercase tracking-wider mb-3">{cat.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.items.map((item) => (
                    <span key={item} className="font-mono text-[11px] text-zinc-400 bg-surface border border-border hover:border-primary/30 hover:text-primary px-2 py-1 transition-colors cursor-default">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Numbers bar */}
          <div className="bg-surface border border-primary/20 p-6 shadow-[0_0_30px_rgba(255,20,147,0.05)]">
            <div className="font-mono text-[10px] text-primary uppercase tracking-wider mb-4">// By the numbers</div>
            <div className="flex flex-wrap gap-8 sm:gap-12">
              {NUMBERS.map((n) => (
                <div key={n.label}>
                  <div className="text-xl sm:text-2xl font-bold gradient-text">{n.value}</div>
                  <div className="text-xs text-zinc-500">{n.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section id="how-it-works" className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionLabel text="05 — Process" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-12">
            Three steps. <span className="text-primary">Zero meetings.</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="relative bg-surface border border-border p-8 hover:border-primary/40 transition-all group hover:shadow-[0_0_30px_rgba(255,20,147,0.08)] overflow-hidden"
              >
                {/* Large step number */}
                <div className="text-6xl font-extrabold gradient-text opacity-20 absolute top-4 right-6 leading-none">
                  {step.num}
                </div>
                <div className="relative">
                  <h3 className="text-lg font-bold mb-3 text-primary">{step.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{step.desc}</p>
                </div>
                {/* Bottom accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ IDEAL CLIENTS ═══ */}
      <section className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionLabel text="06 — Ideal Clients" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-12">Who this is for</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {IDEAL_CLIENTS.map((client) => (
              <div
                key={client.title}
                className="bg-surface border border-border p-6 hover:border-primary/40 transition-all group hover:shadow-[0_0_30px_rgba(255,20,147,0.08)] relative overflow-hidden"
              >
                {/* Pink left accent */}
                <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-b from-primary via-primary/50 to-transparent" />

                <h3 className="text-lg font-bold mb-3 group-hover:text-primary transition-colors pl-3">{client.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed mb-4 pl-3">{client.desc}</p>
                <div className="font-mono text-xs text-primary border-t border-primary/20 pt-3 pl-3">
                  → {client.quote}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section id="contact" className="relative py-20 md:py-28 px-6 border-t border-primary/10">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        {/* Background glow */}
        <div className="absolute bottom-0 left-[50%] -translate-x-1/2 w-[600px] h-[400px] bg-primary/10 rounded-full blur-[200px] pointer-events-none" />

        <div className="max-w-3xl mx-auto text-center relative">
          <div className="bg-gradient-to-br from-surface via-surface to-primary/10 border border-primary/30 p-12 sm:p-16 shadow-[0_0_60px_rgba(255,20,147,0.1)]">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Ready to build something<span className="text-primary">?</span>
            </h2>
            <p className="text-zinc-400 mb-8 max-w-lg mx-auto">
              No pitch decks. No 6-meeting onboarding. Tell us what you need —
              we&rsquo;ll have agents working on it before most agencies send a proposal.
            </p>
            <a
              href="mailto:pwdesignhtx@gmail.com"
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primaryHover text-white text-sm font-bold uppercase tracking-wider px-10 py-4 transition-all shadow-[0_0_40px_rgba(255,20,147,0.3)] hover:shadow-[0_0_60px_rgba(255,20,147,0.5)]"
            >
              pwdesignhtx@gmail.com <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer className="border-t border-primary/10 py-10 px-6 relative">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 bg-primary flex items-center justify-center font-bold text-white text-[10px] shadow-[0_0_10px_rgba(255,20,147,0.3)]">
              PW
            </div>
            <span className="font-mono text-xs text-zinc-500">
              &copy; {new Date().getFullYear()} Paulweezydesign &middot; Houston, TX
            </span>
          </div>
          <div className="flex items-center gap-6 font-mono text-xs text-zinc-500">
            <a href="mailto:pwdesignhtx@gmail.com" className="hover:text-primary transition-colors">Email</a>
            <a href="https://github.com/paulweezydesign" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">GitHub</a>
            <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
