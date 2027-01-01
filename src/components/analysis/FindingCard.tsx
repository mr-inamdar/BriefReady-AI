import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { MOTION } from '../../styles/tokens'
import type { AnalysisFinding, PriorityLevel } from '../../types/analysis'
import { Badge, Button, Card, Input, Textarea } from '../ui'
import type { BadgeVariant } from '../ui'

export interface FindingCardProps {
  finding: AnalysisFinding
  isSelected: boolean
  onSelect: () => void
  onUpdate: (
    findingId: string,
    updates: {
      title?: string
      description?: string
      reviewed?: boolean
      resolved?: boolean
    },
  ) => void
}

const priorityMeta: Record<PriorityLevel, { label: string; variant: BadgeVariant }> = {
  high: { label: 'High Priority', variant: 'danger' },
  medium: { label: 'Medium', variant: 'marigold' },
  low: { label: 'Low', variant: 'default' },
}

export function FindingCard({
  finding,
  isSelected,
  onSelect,
  onUpdate,
}: FindingCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(finding.title)
  const [draftDescription, setDraftDescription] = useState(finding.description)

  const pMeta = priorityMeta[finding.priority]

  const handleSaveEdit = () => {
    if (!draftTitle.trim()) return
    onUpdate(finding.id, {
      title: draftTitle.trim(),
      description: draftDescription.trim(),
    })
    setIsEditing(false)
  }

  return (
    <Card
      variant={isSelected ? 'strong' : 'glass'}
      padding="md"
      onClick={onSelect}
      className={[
        'cursor-pointer transition-all duration-200',
        isSelected
          ? 'ring-2 ring-[#EAAA00] shadow-[0_18px_44px_-16px_rgba(58,15,52,0.22)]'
          : 'hover:-translate-y-0.5',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={pMeta.variant} dot>
              {pMeta.label}
            </Badge>
            {finding.reviewed && (
              <Badge variant="success" dot>
                Reviewed
              </Badge>
            )}
            {finding.resolved && (
              <Badge variant="pale" dot>
                Resolved
              </Badge>
            )}
          </div>

          <h3 className="font-medium text-[15px] text-[#3A0F34] leading-snug pt-0.5">
            {finding.title}
          </h3>
        </div>

        <button
          type="button"
          aria-label={isExpanded ? 'Collapse finding' : 'Expand finding'}
          aria-expanded={isExpanded}
          onClick={(e) => {
            e.stopPropagation()
            onSelect()
            setIsExpanded((prev) => !prev)
          }}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 border border-[#3A0F34]/10 text-[#3A0F34] hover:bg-white transition-colors cursor-pointer"
        >
          <motion.span
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2, ease: MOTION.easeOut }}
            className="inline-flex"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </motion.span>
        </button>
      </div>

      <p className="mt-2 text-xs sm:text-sm text-[#777780] leading-relaxed">
        {finding.description}
      </p>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: MOTION.easeOut }}
            onClick={(e) => e.stopPropagation()}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-4 border-t border-[#3A0F34]/[0.08] space-y-3">
              {isEditing ? (
                <div className="space-y-3">
                  <Input
                    label="Requirement / Finding Title"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                  />
                  <Textarea
                    label="Details"
                    rows={3}
                    value={draftDescription}
                    onChange={(e) => setDraftDescription(e.target.value)}
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<X className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setDraftTitle(finding.title)
                        setDraftDescription(finding.description)
                        setIsEditing(false)
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                      onClick={handleSaveEdit}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#704466]">
                    <Sparkles className="h-3.5 w-3.5 text-[#EAAA00]" />
                    Source: “{finding.evidence.highlightedPhrase}”
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => setIsEditing(true)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant={finding.reviewed ? 'secondary' : 'outline'}
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() =>
                        onUpdate(finding.id, { reviewed: !finding.reviewed })
                      }
                    >
                      {finding.reviewed ? 'Reviewed' : 'Mark Reviewed'}
                    </Button>
                    {(finding.category === 'ambiguity' ||
                      finding.category === 'conflict') && (
                      <Button
                        variant={finding.resolved ? 'secondary' : 'accent'}
                        size="sm"
                        onClick={() =>
                          onUpdate(finding.id, { resolved: !finding.resolved })
                        }
                      >
                        {finding.resolved ? 'Resolved' : 'Resolve'}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}
