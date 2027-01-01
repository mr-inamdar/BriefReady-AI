import { BookmarkCheck, Check, Copy, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Modal,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import { useProjects } from '../context/useProjects'
import type { ProjectBrief } from '../data/mockData'

export function SavedBriefsPage() {
  const { projects, savedIds, toggleSaved } = useProjects()
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [selectedBrief, setSelectedBrief] = useState<ProjectBrief | null>(null)

  const savedBriefs = projects.filter((p) => savedIds.includes(p.id))

  const handleCopy = async (brief: ProjectBrief) => {
    const text = `${brief.title} (${brief.team})\nClarity Score: ${brief.score}/100\n\n${brief.summary}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
    setCopiedId(brief.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6">
      <Card variant="aubergine" padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <Badge
              variant="marigold"
              dot
              className="bg-[#EAAA00]/20 text-[#FDE68A] border-[#EAAA00]/35"
            >
              Saved Briefs
            </Badge>
            <h2 className="font-editorial text-3xl sm:text-4xl text-white">
              Ready-to-share project briefs
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Quickly copy, inspect, or manage your bookmarked briefs before client
              sign-off.
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 border border-white/20 text-[#F3C84B]">
            <BookmarkCheck className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>
      </Card>

      {savedBriefs.length === 0 ? (
        <Card variant="strong" padding="lg" className="text-center space-y-3">
          <h3 className="font-editorial text-2xl text-[#3A0F34]">
            No saved briefs yet
          </h3>
          <p className="text-sm text-[#777780]">
            Bookmark any project from the action menu or run a new analysis.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/new-analysis">
              <Button variant="accent" size="sm">
                New Analysis
              </Button>
            </Link>
            <Link to="/projects">
              <Button variant="secondary" size="sm">
                Browse Projects
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedBriefs.map((brief) => (
            <StaggerItem key={brief.id}>
              <Card variant="strong" hoverable padding="md" className="flex flex-col h-full">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#704466]">
                      {brief.id} · {brief.team}
                    </span>
                    <Badge variant="marigold">{brief.score}/100</Badge>
                  </div>
                  <CardTitle editorial className="mt-1.5 text-[#3A0F34]">
                    {brief.title}
                  </CardTitle>
                  <CardDescription>{brief.summary}</CardDescription>
                </CardHeader>

                <CardContent className="mt-4">
                  <ul className="space-y-1.5 text-xs text-[#211A20]">
                    {brief.aiNotes.slice(0, 2).map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-[#EAAA00] shrink-0 mt-0.5" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter className="mt-auto">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedBrief(brief)}
                    >
                      Inspect
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={
                        copiedId === brief.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => handleCopy(brief)}
                    >
                      {copiedId === brief.id ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaved(brief.id)}
                    aria-label={`Remove ${brief.title} from saved briefs`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#777780] hover:text-rose-700 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </CardFooter>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      <Modal
        open={Boolean(selectedBrief)}
        onClose={() => setSelectedBrief(null)}
        title={selectedBrief?.title ?? 'Saved Brief'}
        description={
          selectedBrief ? `${selectedBrief.team} · ${selectedBrief.submittedAt}` : undefined
        }
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedBrief(null)}>
            Close
          </Button>
        }
      >
        {selectedBrief && (
          <div className="space-y-4">
            <p className="text-sm text-[#211A20] leading-relaxed">
              {selectedBrief.summary}
            </p>
            <div className="space-y-2">
              {selectedBrief.aiNotes.map((note) => (
                <div
                  key={note}
                  className="flex items-start gap-2.5 text-sm text-[#211A20] rounded-xl bg-white/80 border border-[#3A0F34]/[0.08] px-3.5 py-2.5"
                >
                  <Sparkles className="h-4 w-4 text-[#EAAA00] shrink-0 mt-0.5" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
