import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  HelpCircle,
  Link2,
  Quote,
  Sparkles,
} from 'lucide-react'
import { MOTION } from '../../styles/tokens'
import type { AnalysisFinding } from '../../types/analysis'
import { Badge, Button, Card } from '../ui'

export interface EvidencePanelProps {
  finding: AnalysisFinding | null
  onToggleReviewed: (finding: AnalysisFinding) => void
  onToggleResolved: (finding: AnalysisFinding) => void
}

function HighlightedSentence({
  sentence,
  phrase,
}: {
  sentence: string
  phrase: string
}) {
  if (!phrase.trim()) {
    return <span>“{sentence}”</span>
  }

  const idx = sentence.toLowerCase().indexOf(phrase.toLowerCase())
  if (idx === -1) {
    return (
      <span>
        “{sentence}”{' '}
        <motion.mark
          initial={{ backgroundColor: 'rgba(234, 170, 0, 0.05)' }}
          animate={{ backgroundColor: 'rgba(234, 170, 0, 0.34)' }}
          transition={{ duration: 0.45, ease: MOTION.easeOut }}
          className="rounded px-1.5 py-0.5 text-[#3A0F34] font-medium"
        >
          {phrase}
        </motion.mark>
      </span>
    )
  }

  const before = sentence.slice(0, idx)
  const match = sentence.slice(idx, idx + phrase.length)
  const after = sentence.slice(idx + phrase.length)

  return (
    <span>
      “{before}
      <motion.mark
        key={phrase}
        initial={{ backgroundColor: 'rgba(234, 170, 0, 0.05)' }}
        animate={{ backgroundColor: 'rgba(234, 170, 0, 0.38)' }}
        transition={{ duration: 0.5, ease: MOTION.easeOut }}
        className="rounded px-1.5 py-0.5 text-[#3A0F34] font-semibold border-b-2 border-[#EAAA00]"
      >
        {match}
      </motion.mark>
      {after}”
    </span>
  )
}

export function EvidencePanel({
  finding,
  onToggleReviewed,
  onToggleResolved,
}: EvidencePanelProps) {
  return (
    <Card variant="strong" padding="lg" className="lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#3A0F34]/[0.08]">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#3A0F34] text-[#EAAA00]">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-editorial text-2xl leading-none text-[#3A0F34]">
              Evidence Linking
            </h2>
            <p className="text-[11px] text-[#777780] mt-0.5">
              Source traceability &amp; AI reasoning
            </p>
          </div>
        </div>
        {finding && (
          <Badge variant={finding.reviewed ? 'success' : 'marigold'} dot>
            {finding.reviewed ? 'Reviewed' : 'Needs Review'}
          </Badge>
        )}
      </div>

      <AnimatePresence mode="wait">
        {finding ? (
          <motion.div
            key={finding.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: MOTION.easeOut }}
            className="mt-5 space-y-5"
          >
            {/* Original Client Sentence + Highlighted Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466]">
                <span className="inline-flex items-center gap-1.5">
                  <Quote className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
                  Original Client Sentence
                </span>
                {finding.evidence.documentRef && (
                  <span className="text-[#777780] normal-case font-medium">
                    {finding.evidence.documentRef}
                  </span>
                )}
              </div>
              <div className="rounded-2xl bg-[#F7F4EF]/90 border border-[#3A0F34]/10 p-4 text-sm leading-relaxed text-[#211A20]">
                <HighlightedSentence
                  sentence={finding.evidence.sourceSentence}
                  phrase={finding.evidence.highlightedPhrase}
                />
              </div>
            </div>

            {/* AI Explanation */}
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466]">
                <Sparkles className="h-3.5 w-3.5 text-[#EAAA00]" aria-hidden="true" />
                AI Explanation
              </p>
              <p className="text-sm text-[#211A20] leading-relaxed rounded-2xl bg-white/75 border border-white p-4 shadow-sm">
                {finding.evidence.aiExplanation}
              </p>
            </div>

            {/* Why Clarification Is Needed */}
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466]">
                <HelpCircle className="h-3.5 w-3.5 text-[#3A0F34]" aria-hidden="true" />
                Why Clarification Is Needed
              </p>
              <p className="text-sm text-[#211A20] leading-relaxed rounded-2xl bg-[#EAAA00]/[0.1] border border-[#EAAA00]/35 p-4">
                {finding.evidence.whyClarificationNeeded}
              </p>
            </div>

            {/* Quick Actions */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <Button
                variant={finding.reviewed ? 'secondary' : 'primary'}
                size="sm"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() => onToggleReviewed(finding)}
              >
                {finding.reviewed ? 'Reviewed' : 'Mark Reviewed'}
              </Button>
              {(finding.category === 'ambiguity' || finding.category === 'conflict') && (
                <Button
                  variant={finding.resolved ? 'secondary' : 'accent'}
                  size="sm"
                  onClick={() => onToggleResolved(finding)}
                >
                  {finding.resolved ? 'Resolved' : 'Resolve'}
                </Button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty-evidence"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-12 text-center space-y-2"
          >
            <p className="font-editorial text-2xl text-[#3A0F34]">
              Select any AI finding
            </p>
            <p className="text-xs text-[#777780] max-w-xs mx-auto leading-relaxed">
              Click a requirement, ambiguity, risk, or question to inspect its
              highlighted source sentence and reasoning.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
