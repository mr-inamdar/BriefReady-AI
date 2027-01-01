import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileWarning,
  GitCompare,
  HelpCircle,
  ListChecks,
  RefreshCw,
  Search,
  ServerCrash,
  ShieldAlert,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { EvidencePanel } from '../components/analysis/EvidencePanel'
import { FindingCard } from '../components/analysis/FindingCard'
import {
  AnimatedCounter,
  Badge,
  Button,
  Card,
  Input,
  Skeleton,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import { analysisApi } from '../services/analysisApi'
import { MOTION } from '../styles/tokens'
import type {
  AnalysisResult,
  FindingCategory,
  PriorityLevel,
  UpdateFindingPayload,
} from '../types/analysis'

type SectionTab = 'all' | 'summary' | FindingCategory

const SECTION_TABS: { id: SectionTab; label: string }[] = [
  { id: 'all', label: 'All Sections' },
  { id: 'summary', label: '1. Project Summary' },
  { id: 'requirement', label: '2. Extracted Requirements' },
  { id: 'ambiguity', label: '3. Ambiguities' },
  { id: 'missing', label: '4. Missing Information' },
  { id: 'conflict', label: '5. Conflicting Requirements' },
  { id: 'risk', label: '6. Risk Analysis' },
  { id: 'question', label: '7. Clarification Questions' },
]

const CATEGORY_SECTIONS: {
  category: FindingCategory
  number: string
  title: string
  subtitle: string
  icon: typeof ListChecks
}[] = [
  {
    category: 'requirement',
    number: '02',
    title: 'Extracted Requirements',
    subtitle: 'Actionable functional & non-functional deliverables.',
    icon: ListChecks,
  },
  {
    category: 'ambiguity',
    number: '03',
    title: 'Ambiguities',
    subtitle: 'Subjective or open-ended statements requiring precision.',
    icon: AlertTriangle,
  },
  {
    category: 'missing',
    number: '04',
    title: 'Missing Information',
    subtitle: 'Essential constraints, users, or metrics omitted from the brief.',
    icon: FileWarning,
  },
  {
    category: 'conflict',
    number: '05',
    title: 'Conflicting Requirements',
    subtitle: 'Contradictions detected across goals, timelines, or specs.',
    icon: GitCompare,
  },
  {
    category: 'risk',
    number: '06',
    title: 'Risk Analysis',
    subtitle: 'Technical, scope, and delivery risks flagged for review.',
    icon: ShieldAlert,
  },
  {
    category: 'question',
    number: '07',
    title: 'Clarification Questions',
    subtitle: 'Targeted questions ready to send to the client.',
    icon: HelpCircle,
  },
]

export function AnalysisResultsPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const stateAnalysis = (location.state as { analysis?: AnalysisResult } | null)?.analysis

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(stateAnalysis ?? null)
  const [loading, setLoading] = useState(!stateAnalysis)
  const [error, setError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<SectionTab>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(
    stateAnalysis?.findings[0]?.id ?? null,
  )

  const loadAnalysis = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = id
        ? await analysisApi.fetchAnalysisById(id)
        : await analysisApi.fetchLatestAnalysis()
      setAnalysis(data)
      setSelectedFindingId(data.findings[0]?.id ?? null)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the BriefReady analysis API.'
      setError(message)
      setAnalysis(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (stateAnalysis) return
    let cancelled = false
    const run = async () => {
      try {
        const data = id
          ? await analysisApi.fetchAnalysisById(id)
          : await analysisApi.fetchLatestAnalysis()
        if (cancelled) return
        setAnalysis(data)
        setSelectedFindingId(data.findings[0]?.id ?? null)
        setError(null)
      } catch (err) {
        if (cancelled) return
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the BriefReady analysis API.'
        setError(message)
        setAnalysis(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [id, stateAnalysis])

  const handleUpdateFinding = async (
    findingId: string,
    payload: UpdateFindingPayload,
  ) => {
    if (!analysis) return

    // Optimistic update backed by the real PATCH API contract
    const previous = analysis
    setAnalysis({
      ...analysis,
      findings: analysis.findings.map((f) =>
        f.id === findingId ? { ...f, ...payload } : f,
      ),
    })

    try {
      const updated = await analysisApi.updateFinding(analysis.id, findingId, payload)
      setAnalysis((curr) =>
        curr
          ? {
              ...curr,
              findings: curr.findings.map((f) => (f.id === findingId ? updated : f)),
            }
          : curr,
      )
    } catch {
      // Revert if backend rejected or is offline
      setAnalysis(previous)
    }
  }

  const filteredFindings = useMemo(() => {
    if (!analysis) return []
    const q = searchQuery.trim().toLowerCase()
    return analysis.findings.filter((f) => {
      const matchesPriority = priorityFilter === 'all' || f.priority === priorityFilter
      const matchesQuery =
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.evidence.sourceSentence.toLowerCase().includes(q)
      return matchesPriority && matchesQuery
    })
  }, [analysis, priorityFilter, searchQuery])

  const selectedFinding = useMemo(
    () => analysis?.findings.find((f) => f.id === selectedFindingId) ?? null,
    [analysis, selectedFindingId],
  )

  const reviewedCount = analysis
    ? analysis.findings.filter((f) => f.reviewed).length
    : 0
  const totalFindings = analysis ? analysis.findings.length : 0
  const reviewPercent =
    totalFindings > 0 ? Math.round((reviewedCount / totalFindings) * 100) : 0

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading analysis results">
        <Skeleton rounded="lg" className="h-44 w-full" />
        <Skeleton rounded="lg" className="h-24 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-7 space-y-4">
            <Skeleton rounded="lg" className="h-36 w-full" />
            <Skeleton rounded="lg" className="h-32 w-full" />
            <Skeleton rounded="lg" className="h-32 w-full" />
          </div>
          <div className="lg:col-span-5">
            <Skeleton rounded="lg" className="h-80 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !analysis) {
    return (
      <Card variant="strong" padding="lg" className="py-14 max-w-2xl mx-auto text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3A0F34] text-[#EAAA00]">
          <ServerCrash className="h-6 w-6" aria-hidden="true" />
        </div>
        <Badge variant="marigold" dot>
          Backend API Required
        </Badge>
        <h2 className="font-editorial text-3xl sm:text-4xl text-[#3A0F34]">
          Analysis results unavailable
        </h2>
        <p className="text-sm text-[#777780] leading-relaxed">
          {error ??
            'No analysis record was returned by the backend API.'}{' '}
          Expected endpoint:{' '}
          <code className="rounded bg-white/80 px-2 py-0.5 text-xs text-[#3A0F34] border border-[#3A0F34]/12">
            GET {analysisApi.getBaseUrl()}
            {id ? `/analyses/${id}` : '/analyses/latest'}
          </code>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            variant="accent"
            size="md"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadAnalysis()}
          >
            Retry Connection
          </Button>
          <Link to="/dashboard">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-7">
      {/* Header Summary Card */}
      <Card variant="aubergine" padding="lg" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-8 h-64 w-64 rounded-full bg-[#EAAA00]/18 blur-3xl"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="marigold"
                dot
                className="bg-[#EAAA00]/20 text-[#FDE68A] border-[#EAAA00]/35"
              >
                Analysis Report · {analysis.id}
              </Badge>
              <span className="text-xs text-white/65">
                {analysis.clientName} · {analysis.analyzedAt}
              </span>
            </div>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-tight text-white">
              {analysis.projectTitle}
            </h2>
          </div>

          {/* Animated Progress & Clarity Score */}
          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 px-5 py-3.5 min-w-[160px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F3C84B]">
                Clarity Score
              </p>
              <p className="mt-1 font-editorial text-4xl leading-none text-white">
                <AnimatedCounter value={analysis.clarityScore} />
                <span className="font-sans text-xs text-white/60 ml-1">/100</span>
              </p>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${analysis.clarityScore}%` }}
                  transition={{ duration: 0.85, ease: MOTION.easeOut }}
                  className="h-full rounded-full bg-gradient-to-r from-[#EAAA00] to-[#FDE68A]"
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 px-5 py-3.5 min-w-[170px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">
                Review Progress
              </p>
              <p className="mt-1 font-editorial text-4xl leading-none text-white">
                {reviewedCount}
                <span className="font-sans text-xs text-white/60 ml-1">
                  / {totalFindings} items
                </span>
              </p>
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  animate={{ width: `${reviewPercent}%` }}
                  transition={{ duration: 0.45, ease: MOTION.easeOut }}
                  className="h-full rounded-full bg-emerald-300"
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Smooth Section Tabs + Search & Priority Filter Bar */}
      <Card variant="strong" padding="md" className="space-y-4">
        <div
          role="tablist"
          aria-label="Analysis sections"
          className="flex flex-wrap items-center gap-1.5"
        >
          {SECTION_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer',
                  isActive ? 'text-white' : 'text-[#704466] hover:text-[#3A0F34]',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="analysis-section-tab"
                    transition={MOTION.spring}
                    className="absolute inset-0 rounded-full bg-[#3A0F34]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            )
          })}
        </div>

        <div className="pt-3 border-t border-[#3A0F34]/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="w-full md:max-w-sm">
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search findings or client quotes..."
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search findings"
              className="rounded-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#704466]">Priority:</span>
            {(['all', 'high', 'medium', 'low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={[
                  'px-3 py-1 rounded-full text-xs font-medium border capitalize transition-all cursor-pointer',
                  priorityFilter === level
                    ? 'bg-[#EAAA00] text-[#211A20] border-[#EAAA00] font-semibold'
                    : 'bg-white/75 text-[#704466] border-white hover:bg-white',
                ].join(' ')}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Main Two-Column Analysis Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: 7 Structured Sections */}
        <div className="lg:col-span-7 space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${priorityFilter}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: MOTION.easeOut }}
              className="space-y-8"
            >
              {/* 1. Project Summary */}
              {(activeTab === 'all' || activeTab === 'summary') && (
                <section aria-label="Project Summary" className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-editorial text-2xl text-[#EAAA00]">01</span>
                    <h2 className="font-editorial text-3xl text-[#3A0F34]">
                      Project Summary
                    </h2>
                  </div>

                  <Card variant="glass" padding="lg" className="space-y-4">
                    <p className="text-sm sm:text-base text-[#211A20] leading-relaxed">
                      {analysis.summary.overview}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div className="rounded-2xl bg-white/75 border border-white p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#704466]">
                          Target Audience
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#3A0F34]">
                          {analysis.summary.targetAudience}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/75 border border-white p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#704466]">
                          Primary Goal
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#3A0F34]">
                          {analysis.summary.primaryGoal}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/75 border border-white p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#704466]">
                          Estimated Scope
                        </p>
                        <p className="mt-1 text-xs font-medium text-[#3A0F34]">
                          {analysis.summary.estimatedScope}
                        </p>
                      </div>
                    </div>
                  </Card>
                </section>
              )}

              {/* 2–7. Finding Sections */}
              {CATEGORY_SECTIONS.filter(
                (sec) => activeTab === 'all' || activeTab === sec.category,
              ).map((section) => {
                const items = filteredFindings.filter(
                  (f) => f.category === section.category,
                )
                const Icon = section.icon

                return (
                  <section
                    key={section.category}
                    aria-label={section.title}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-editorial text-2xl text-[#EAAA00]">
                          {section.number}
                        </span>
                        <div>
                          <h2 className="font-editorial text-3xl leading-none text-[#3A0F34]">
                            {section.title}
                          </h2>
                          <p className="mt-1 text-xs text-[#777780]">
                            {section.subtitle}
                          </p>
                        </div>
                      </div>
                      <Badge variant="pale">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {items.length}
                      </Badge>
                    </div>

                    {items.length === 0 ? (
                      <Card variant="tinted" padding="md">
                        <p className="text-xs text-[#704466] flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-[#EAAA00]" />
                          No findings match the current filter in this section.
                        </p>
                      </Card>
                    ) : (
                      <StaggerGrid className="space-y-3">
                        {items.map((finding) => (
                          <StaggerItem key={finding.id}>
                            <FindingCard
                              finding={finding}
                              isSelected={selectedFindingId === finding.id}
                              onSelect={() => setSelectedFindingId(finding.id)}
                              onUpdate={(idArg, updates) =>
                                void handleUpdateFinding(idArg, updates)
                              }
                            />
                          </StaggerItem>
                        ))}
                      </StaggerGrid>
                    )}
                  </section>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right: Sticky Evidence Linking Panel */}
        <div className="lg:col-span-5">
          <EvidencePanel
            finding={selectedFinding}
            onToggleReviewed={(f) =>
              void handleUpdateFinding(f.id, { reviewed: !f.reviewed })
            }
            onToggleResolved={(f) =>
              void handleUpdateFinding(f.id, { resolved: !f.resolved })
            }
          />
        </div>
      </div>
    </div>
  )
}
