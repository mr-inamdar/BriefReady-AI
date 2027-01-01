import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MOTION } from '../../styles/tokens'
import { Badge, Card } from '../ui'

const SAMPLES = [
  {
    id: 'vague',
    label: 'Vague Request',
    text: 'Can you build a modern dashboard app for our team sometime next month? It should look super clean, use AI, and help managers make better decisions.',
  },
  {
    id: 'partial',
    label: 'Partial Brief',
    text: 'Build a React portal for EnCode 2027 judges to score 40 team submissions by January 30. Must support login, rubric sliders, and CSV export.',
  },
  {
    id: 'clear',
    label: 'Clear Brief',
    text: 'Objective: Build a web-based judge portal for EnCode 2027 used by 12 track reviewers. Scope: OAuth sign-in, weighted 4-criterion rubric form, offline draft save, and CSV export. Deadline: Jan 30. Success metric: < 2 min average review time.',
  },
]

interface CheckResult {
  id: string
  label: string
  passed: boolean
  hint: string
}

export function BriefValidationWidget() {
  const [text, setText] = useState(SAMPLES[0].text)
  const [activeSample, setActiveSample] = useState(SAMPLES[0].id)

  const analysis = useMemo<{ score: number; checks: CheckResult[] }>(() => {
    const lower = text.toLowerCase()
    const checks: CheckResult[] = [
      {
        id: 'audience',
        label: 'Target user / audience defined',
        passed: /user|team|judge|reviewer|manager|customer|client|student|admin/.test(lower),
        hint: 'Name who will actually use the product every day.',
      },
      {
        id: 'scope',
        label: 'Concrete features & boundaries',
        passed: /login|oauth|export|csv|rubric|portal|form|api|save|search|filter|dashboard/.test(
          lower,
        ) && text.trim().length > 85,
        hint: 'List 2–4 specific MVP deliverables instead of broad themes.',
      },
      {
        id: 'timeline',
        label: 'Specific deadline or milestone',
        passed: /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\s*(day|week|hour)|q[1-4]|202\d)\b/.test(
          lower,
        ),
        hint: 'Replace “sometime soon” with a real target date or sprint window.',
      },
      {
        id: 'metric',
        label: 'Measurable success metric',
        passed: /metric|kpi|%|<\s*\d|increase|reduce|under \d|average|score|target/.test(
          lower,
        ),
        hint: 'Define how everyone will know the project succeeded.',
      },
      {
        id: 'ambiguity',
        label: 'Low buzzword ambiguity',
        passed: !/super clean|make better decisions|just make it|sometime next/.test(lower),
        hint: 'Swap subjective phrases like “super clean” for concrete requirements.',
      },
    ]

    const passedCount = checks.filter((c) => c.passed).length
    const score = Math.round((passedCount / checks.length) * 100)
    return { score, checks }
  }, [text])

  const loadSample = (sample: (typeof SAMPLES)[number]) => {
    setActiveSample(sample.id)
    setText(sample.text)
  }

  const scoreTone =
    analysis.score >= 80
      ? { label: 'Ready for Kickoff', variant: 'success' as const }
      : analysis.score >= 45
        ? { label: 'Needs Refinement', variant: 'marigold' as const }
        : { label: 'Too Ambiguous', variant: 'danger' as const }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Editable Brief */}
      <Card variant="strong" padding="lg" className="lg:col-span-7 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#704466]">
            Try a client request
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => loadSample(sample)}
                className={[
                  'px-3 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer',
                  activeSample === sample.id
                    ? 'bg-[#3A0F34] text-white border-[#3A0F34]'
                    : 'bg-white/75 text-[#704466] border-[#3A0F34]/12 hover:bg-white hover:text-[#3A0F34]',
                ].join(' ')}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <label htmlFor="landing-brief-input" className="sr-only">
          Project brief input
        </label>
        <textarea
          id="landing-brief-input"
          value={text}
          onChange={(e) => {
            setActiveSample('custom')
            setText(e.target.value)
          }}
          rows={6}
          placeholder="Paste a vague client request here to test live clarity validation..."
          className="flex-1 w-full rounded-2xl bg-white/80 p-4 text-sm sm:text-[15px] leading-relaxed text-[#211A20] border border-[#3A0F34]/12 focus:bg-white focus:border-[#3A0F34]/40 focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,15,52,0.1)] resize-none transition-all"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#777780]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
            Live client-side rubric preview
          </span>
          <span>{text.trim().split(/\s+/).filter(Boolean).length} words</span>
        </div>
      </Card>

      {/* Right: Live Clarity Scorecard */}
      <Card variant="aubergine" padding="lg" className="lg:col-span-5 flex flex-col">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3C84B]">
              Clarity Index
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <motion.span
                key={analysis.score}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: MOTION.easeOut }}
                className="font-editorial text-5xl sm:text-6xl leading-none text-white"
              >
                {analysis.score}
              </motion.span>
              <span className="text-sm text-white/60">/100</span>
            </div>
          </div>
          <Badge
            variant={scoreTone.variant}
            dot
            className={
              scoreTone.variant === 'marigold'
                ? 'bg-[#EAAA00]/22 text-[#FDE68A] border-[#EAAA00]/40'
                : scoreTone.variant === 'success'
                  ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/35'
                  : 'bg-rose-500/20 text-rose-100 border-rose-400/35'
            }
          >
            {scoreTone.label}
          </Badge>
        </div>

        <div className="mt-4 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#EAAA00] to-[#FDE68A]"
            animate={{ width: `${analysis.score}%` }}
            transition={{ duration: 0.45, ease: MOTION.easeOut }}
          />
        </div>

        <ul className="mt-6 space-y-2.5 flex-1">
          <AnimatePresence initial={false}>
            {analysis.checks.map((check) => (
              <li
                key={check.id}
                className="flex items-start gap-2.5 rounded-xl bg-white/10 border border-white/12 px-3.5 py-2.5 text-xs"
              >
                {check.passed ? (
                  <CheckCircle2
                    className="h-4 w-4 text-[#F3C84B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="h-4 w-4 text-rose-300 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-white">{check.label}</p>
                  {!check.passed && (
                    <p className="mt-0.5 text-white/65 leading-relaxed">{check.hint}</p>
                  )}
                </div>
              </li>
            ))}
          </AnimatePresence>
        </ul>
      </Card>
    </div>
  )
}
