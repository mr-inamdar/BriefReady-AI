import { motion, useScroll, useTransform } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileSearch,
  GitBranch,
  Layers,
  Link2,
  MessageSquareQuote,
  Radar,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BriefValidationWidget } from '../components/landing/BriefValidationWidget'
import {
  AmbientBackground,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import { MOTION } from '../styles/tokens'

const NAV_SECTIONS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'reasoning', label: 'Evidence' },
  { id: 'validation', label: 'Validate' },
]

const STEPS = [
  {
    number: '01',
    title: 'Capture raw intent',
    description:
      'Drop in messy email threads, voice-note transcripts, or bullet-point requests from stakeholders—no formatting required.',
    meta: 'Email · Slack · Docs',
  },
  {
    number: '02',
    title: 'Structure with AI',
    description:
      'BriefReady distills objectives, target users, MVP scope, constraints, and measurable outcomes into a crisp editorial brief.',
    meta: 'Structured Schema',
  },
  {
    number: '03',
    title: 'Validate before kickoff',
    description:
      'Spot ambiguity, link every requirement to source evidence, and lock down scope before a single hour of engineering is spent.',
    meta: 'Ready for Build',
  },
]

const CAPABILITIES = [
  {
    title: 'Structured Brief Synthesis',
    description:
      'Turns sprawling paragraphs into scannable problem statements, goals, non-goals, and prioritized deliverables.',
    icon: Layers,
    tag: 'Core',
  },
  {
    title: 'Dependency Mapping',
    description:
      'Surfaces hidden API dependencies, design bottlenecks, and third-party assumptions before sprint planning begins.',
    icon: GitBranch,
    tag: 'Planning',
  },
  {
    title: 'Ambiguity Radar',
    description:
      'Highlights subjective words like “fast,” “modern,” or “seamless” and suggests concrete, testable criteria instead.',
    icon: Radar,
    tag: 'Quality',
  },
  {
    title: 'Source-Linked Auditing',
    description:
      'Preserves full traceability so reviewers can verify why every requirement made it into the final project brief.',
    icon: FileSearch,
    tag: 'Trust',
  },
]

export function LandingPage() {
  const [activeSection, setActiveSection] = useState('')
  const heroRef = useRef<HTMLElement>(null)
  const evidenceRef = useRef<HTMLElement>(null)

  // Subtle hero parallax
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroCardY = useTransform(heroScroll, [0, 1], [0, -48])
  const heroGlowY = useTransform(heroScroll, [0, 1], [0, 56])
  const heroChipY = useTransform(heroScroll, [0, 1], [0, -24])

  // Subtle parallax for evidence panel
  const { scrollYProgress: evidenceScroll } = useScroll({
    target: evidenceRef,
    offset: ['start end', 'end start'],
  })
  const evidenceCardY = useTransform(evidenceScroll, [0, 1], [24, -24])

  // IntersectionObserver for floating nav active section tracking
  useEffect(() => {
    const elements = NAV_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      Boolean,
    ) as HTMLElement[]
    if (!elements.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id)
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.15, 0.4, 0.7] },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="min-h-dvh relative text-[#211A20]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] rounded-full bg-[#3A0F34] px-4 py-2 text-xs font-semibold text-white shadow-lg"
      >
        Skip to main content
      </a>
      <AmbientBackground />

      {/* Floating Glass Header */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-10 pt-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4 rounded-full bg-white/65 backdrop-blur-2xl border border-white/85 px-4 sm:px-6 h-15 shadow-[0_14px_40px_-16px_rgba(58,15,52,0.16),inset_0_1px_0_rgba(255,255,255,0.95)]">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#491542] to-[#3A0F34] shadow-sm">
              <span className="font-editorial text-lg leading-none text-white">B</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#EAAA00] ring-2 ring-white"
              />
            </span>
            <span className="font-editorial text-xl tracking-[-0.01em] text-[#3A0F34]">
              BriefReady
            </span>
          </Link>

          <nav
            aria-label="Landing page sections"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className={[
                  'px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
                  activeSection === section.id
                    ? 'bg-[#3A0F34]/10 text-[#3A0F34]'
                    : 'text-[#704466] hover:text-[#3A0F34] hover:bg-white/60',
                ].join(' ')}
              >
                {section.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/dashboard" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                Dashboard
              </Button>
            </Link>
            <Link to="/review">
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5 text-[#EAAA00]" />}
              >
                Start Your Brief
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 focus:outline-none"
      >
        {/* 1. HERO SECTION */}
        <section
          ref={heroRef}
          className="relative pt-14 sm:pt-20 lg:pt-24 pb-20 sm:pb-28"
        >
          <motion.div
            style={{ y: heroGlowY }}
            aria-hidden="true"
            className="pointer-events-none absolute top-6 right-1/4 h-72 w-72 rounded-full bg-[#EAAA00]/18 blur-3xl -z-10"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Editorial Copy */}
            <div className="lg:col-span-7 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: MOTION.easeOut }}
              >
                <Badge variant="marigold" dot>
                  EnCode 2027 · Editorial AI Workspace
                </Badge>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: MOTION.easeOut }}
                className="font-editorial text-5xl sm:text-6xl lg:text-[74px] leading-[0.99] tracking-[-0.02em] text-[#3A0F34]"
              >
                Every Great Project Starts With{' '}
                <span className="italic text-[#704466] underline decoration-[#EAAA00] decoration-[3px] underline-offset-[10px]">
                  Clarity.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.16, ease: MOTION.easeOut }}
                className="max-w-xl text-base sm:text-lg text-[#777780] leading-relaxed"
              >
                Transform vague client requests into structured, actionable project
                briefs using AI.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: MOTION.easeOut }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <Link to="/review">
                  <Button
                    variant="primary"
                    size="lg"
                    rightIcon={<ArrowRight className="h-4 w-4 text-[#EAAA00]" />}
                  >
                    Start Your Brief
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button variant="secondary" size="lg">
                    Discover How It Works
                  </Button>
                </a>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.36 }}
                className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-[#704466]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
                  Evidence-linked citations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
                  Automated scope guardrails
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
                  Zero ambiguity before kickoff
                </span>
              </motion.div>
            </div>

            {/* Floating Glassmorphism Preview Stack */}
            <div className="lg:col-span-5 relative">
              <motion.div
                style={{ y: heroCardY }}
                initial={{ opacity: 0, y: 28, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.72, delay: 0.2, ease: MOTION.easeOut }}
              >
                <Card variant="strong" padding="lg" className="relative z-10">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#3A0F34]/[0.08]">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466]">
                        Structured Brief
                      </p>
                      <p className="font-editorial text-2xl text-[#3A0F34]">
                        GridPulse Portal
                      </p>
                    </div>
                    <Badge variant="marigold" dot>
                      94 / 100
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-xl bg-[#F7F4EF]/90 border border-[#3A0F34]/[0.06] p-3">
                      <span className="font-semibold text-[#3A0F34]">Objective</span>
                      <p className="mt-1 text-[#777780] leading-relaxed">
                        Forecast neighborhood solar battery load with live telemetry
                        for 12 pilot stations.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-[#DDE3E8]/50 border border-white p-3">
                        <span className="text-[#704466] font-medium">Timeline</span>
                        <p className="mt-0.5 text-sm font-semibold text-[#3A0F34]">
                          36-hr MVP
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#DDE3E8]/50 border border-white p-3">
                        <span className="text-[#704466] font-medium">Confidence</span>
                        <p className="mt-0.5 text-sm font-semibold text-[#3A0F34]">
                          High · Verified
                        </p>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>

              {/* Floating chip overlay */}
              <motion.div
                style={{ y: heroChipY }}
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="relative sm:absolute sm:-bottom-6 sm:-left-8 z-20 mt-4 sm:mt-0 inline-flex items-center gap-2.5 rounded-2xl bg-[#3A0F34] text-white px-4 py-3 shadow-[0_18px_40px_-14px_rgba(58,15,52,0.55)] border border-white/15"
              >
                <Sparkles className="h-4 w-4 text-[#EAAA00]" aria-hidden="true" />
                <div className="leading-tight">
                  <p className="text-xs font-semibold">3 vague clauses resolved</p>
                  <p className="text-[11px] text-white/65">Linked to source email #4</p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 2. PROBLEM STATEMENT */}
        <section className="py-16 sm:py-24 border-t border-[#3A0F34]/[0.08]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <Reveal className="lg:col-span-5">
              <Card variant="tinted" padding="lg" className="relative">
                <div className="flex items-center gap-2 text-xs font-medium text-[#704466] mb-3">
                  <MessageSquareQuote className="h-4 w-4 text-[#EAAA00]" aria-hidden="true" />
                  Incoming Client Email · Unstructured
                </div>
                <blockquote className="font-editorial italic text-2xl sm:text-[27px] leading-snug text-[#3A0F34]">
                  “We need a sleek AI app that just works across teams, maybe some
                  analytics too. Let’s keep it flexible and launch soon.”
                </blockquote>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Badge variant="danger" dot>
                    No target user
                  </Badge>
                  <Badge variant="warning" dot>
                    Unclear scope
                  </Badge>
                  <Badge variant="default">No deadline</Badge>
                </div>
              </Card>
            </Reveal>

            <Reveal delay={0.1} className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#704466]">
                The Problem
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.06] text-[#3A0F34]">
                Most projects don’t fail in code. They fail in the brief.
              </h2>
              <p className="max-w-2xl text-base text-[#777780] leading-relaxed">
                Ambiguous requests silently multiply rework, misaligned demos, and
                missed deadlines. BriefReady turns fragmented conversations into one
                unambiguous source of truth before anyone opens an editor.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3">
                {[
                  { stat: '72%', label: 'of briefs lack measurable criteria' },
                  { stat: '3.4×', label: 'faster kickoff alignment' },
                  { stat: '100%', label: 'traceable client citations' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-white/60 backdrop-blur-md border border-white p-4 shadow-sm"
                  >
                    <p className="font-editorial text-3xl sm:text-4xl text-[#3A0F34]">
                      {item.stat}
                    </p>
                    <p className="mt-1 text-xs text-[#777780] leading-snug">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. HOW BRIEFREADY WORKS */}
        <section id="how-it-works" className="py-16 sm:py-24 scroll-mt-24">
          <Reveal className="max-w-2xl space-y-3 mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#704466]">
              How BriefReady Works
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[#3A0F34]">
              Three quiet steps from raw request to build-ready clarity.
            </h2>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((step) => (
              <StaggerItem key={step.number}>
                <Card hoverable padding="lg" className="h-full flex flex-col">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-5xl leading-none text-[#EAAA00]">
                      {step.number}
                    </span>
                    <Badge variant="default">{step.meta}</Badge>
                  </div>
                  <CardHeader className="mt-6">
                    <CardTitle editorial className="text-[#3A0F34]">
                      {step.title}
                    </CardTitle>
                    <CardDescription>{step.description}</CardDescription>
                  </CardHeader>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>

        {/* 4. AI-POWERED CAPABILITIES */}
        <section
          id="capabilities"
          className="py-16 sm:py-24 border-t border-[#3A0F34]/[0.08] scroll-mt-24"
        >
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#704466]">
                AI-Powered Capabilities
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[#3A0F34]">
                Thoughtful intelligence built for editorial clarity.
              </h2>
            </div>
            <Link to="/dashboard">
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              >
                Explore Workspace
              </Button>
            </Link>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon
              return (
                <StaggerItem key={cap.title}>
                  <Card hoverable padding="md" className="h-full flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#3A0F34] text-[#EAAA00] shadow-sm">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <Badge variant="pale">{cap.tag}</Badge>
                    </div>
                    <CardHeader className="mt-5">
                      <CardTitle className="text-[#3A0F34]">{cap.title}</CardTitle>
                      <CardDescription className="text-xs sm:text-sm">
                        {cap.description}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </StaggerItem>
              )
            })}
          </StaggerGrid>
        </section>

        {/* 5. EVIDENCE-LINKED REASONING */}
        <section id="reasoning" ref={evidenceRef} className="py-16 sm:py-24 scroll-mt-24">
          <Card variant="aubergine" padding="lg" className="relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#EAAA00]/16 blur-3xl"
            />
            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <Badge
                  variant="marigold"
                  dot
                  className="bg-[#EAAA00]/18 text-[#FDE68A] border-[#EAAA00]/35"
                >
                  Evidence-Linked Reasoning
                </Badge>
                <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-white">
                  Every claim points straight back to its source.
                </h2>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  No black-box summaries. Each extracted requirement, deadline, and
                  risk flag links directly to the exact line in your client’s brief or
                  call notes.
                </p>
              </div>

              <motion.div
                style={{ y: evidenceCardY }}
                className="lg:col-span-7 space-y-3"
              >
                {[
                  {
                    requirement: 'Support offline draft saving for track reviewers',
                    source: '“Wi-Fi drops in the auditorium every afternoon.”',
                    ref: 'Meeting Transcript · 14:22',
                  },
                  {
                    requirement: 'Limit v1 language pack to English & Hindi',
                    source: '“Two rock-solid languages beat six half-tested ones.”',
                    ref: 'Mentor Note · Slack #health',
                  },
                ].map((link) => (
                  <div
                    key={link.requirement}
                    className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#F3C84B]">
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {link.ref}
                      </span>
                      <p className="text-sm sm:text-base font-medium text-white">
                        {link.requirement}
                      </p>
                    </div>
                    <p className="font-editorial italic text-base text-white/78 sm:max-w-[240px] sm:text-right shrink-0">
                      {link.source}
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>
          </Card>
        </section>

        {/* 6. SCOPE CREEP DETECTION */}
        <section className="py-16 sm:py-24 border-t border-[#3A0F34]/[0.08]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#704466]">
                Scope Creep Detection
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[#3A0F34]">
                Catch quiet expansion before it derails delivery.
              </h2>
              <p className="text-base text-[#777780] leading-relaxed">
                Compare newly requested features against your approved baseline brief.
                BriefReady flags out-of-scope additions instantly with clear trade-off
                notes.
              </p>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card variant="strong" padding="md" className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#704466]">
                    Baseline Scope
                  </span>
                  <Badge variant="success" dot>
                    Locked
                  </Badge>
                </div>
                <ul className="space-y-2.5 text-sm text-[#211A20]">
                  {[
                    'Single-track submission portal',
                    '4-criterion weighted rubric',
                    'CSV score export',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-700 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card
                padding="md"
                className="space-y-3 border-[#EAAA00]/50 bg-[#EAAA00]/[0.08]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6B4A00]">
                    Flagged Addition
                  </span>
                  <Badge variant="marigold" dot>
                    +18 hrs
                  </Badge>
                </div>
                <ul className="space-y-2.5 text-sm text-[#211A20]">
                  <li className="flex items-start gap-2">
                    <ShieldAlert
                      className="h-4 w-4 text-[#B88400] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>Custom Slack bot notifications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle
                      className="h-4 w-4 text-[#B88400] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>Real-time multi-judge video room</span>
                  </li>
                </ul>
                <p className="text-xs text-[#6B4A00] pt-1">
                  Recommended: defer to Phase 2 stretch goals.
                </p>
              </Card>
            </Reveal>
          </div>
        </section>

        {/* 7. INTERACTIVE BRIEF VALIDATION */}
        <section
          id="validation"
          className="py-16 sm:py-24 border-t border-[#3A0F34]/[0.08] scroll-mt-24"
        >
          <Reveal className="max-w-2xl space-y-3 mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#704466]">
              Interactive Validation
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] text-[#3A0F34]">
              Test how clear your next brief really is.
            </h2>
            <p className="text-base text-[#777780]">
              Switch between examples or paste your own request to see live structural
              checks right in the browser.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <BriefValidationWidget />
          </Reveal>
        </section>

        {/* 8. FINAL CTA */}
        <section className="py-12 sm:py-20">
          <Reveal>
            <Card
              variant="aubergine"
              padding="lg"
              className="text-center py-14 sm:py-20 px-6 relative"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-[#EAAA00]/20 blur-3xl"
              />
              <div className="relative max-w-2xl mx-auto space-y-5">
                <Badge
                  variant="marigold"
                  dot
                  className="bg-[#EAAA00]/18 text-[#FDE68A] border-[#EAAA00]/35"
                >
                  Built for EnCode 2027
                </Badge>
                <h2 className="font-editorial text-4xl sm:text-5xl lg:text-6xl leading-[1.04] text-white">
                  Turn ambiguity into momentum.
                </h2>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-lg mx-auto">
                  Start with a calmer, sharper brief—and give every contributor clarity
                  from day one.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                  <Link to="/review">
                    <Button
                      variant="accent"
                      size="lg"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Start Your Brief
                    </Button>
                  </Link>
                  <Link to="/dashboard">
                    <Button variant="secondary" size="lg">
                      Open Dashboard
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          </Reveal>
        </section>
      </main>

      {/* 9. FOOTER */}
      <footer className="border-t border-[#3A0F34]/[0.09] bg-white/45 backdrop-blur-xl mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3A0F34] text-white font-editorial text-base">
                B
              </span>
              <span className="font-editorial text-xl text-[#3A0F34]">BriefReady</span>
            </div>
            <p className="text-xs text-[#777780]">
              From vague requests to clear projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#704466]">
            <a href="#how-it-works" className="hover:text-[#3A0F34] transition-colors">
              How it works
            </a>
            <a href="#capabilities" className="hover:text-[#3A0F34] transition-colors">
              Capabilities
            </a>
            <a href="#validation" className="hover:text-[#3A0F34] transition-colors">
              Validation
            </a>
            <Link to="/dashboard" className="hover:text-[#3A0F34] transition-colors">
              Dashboard
            </Link>
            <Link to="/guidelines" className="hover:text-[#3A0F34] transition-colors">
              Rubric
            </Link>
          </div>

          <p className="text-xs text-[#777780]">© 2027 BriefReady · EnCode 2027</p>
        </div>
      </footer>
    </div>
  )
}
