import { Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import type { BadgeVariant } from '../components/ui'
import { MOCK_BRIEFS } from '../data/mockData'
import type { BriefStatus, ProjectBrief } from '../data/mockData'

interface LayoutContext {
  searchQuery: string
  openNewBrief: () => void
}

const statusOptions: { value: 'all' | BriefStatus; label: string }[] = [
  { value: 'all', label: 'All Briefs' },
  { value: 'approved', label: 'Approved' },
  { value: 'needs-review', label: 'Needs Review' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'flagged', label: 'Flagged' },
]

const statusMeta: Record<BriefStatus, { label: string; variant: BadgeVariant }> = {
  approved: { label: 'Approved', variant: 'success' },
  'needs-review': { label: 'Needs Review', variant: 'warning' },
  'in-progress': { label: 'In Progress', variant: 'info' },
  flagged: { label: 'Flagged', variant: 'danger' },
}

export function BriefsPage() {
  const { searchQuery: globalSearch, openNewBrief } = useOutletContext<LayoutContext>()
  const [localSearch, setLocalSearch] = useState('')
  const [activeStatus, setActiveStatus] = useState<'all' | BriefStatus>('all')
  const [selectedBrief, setSelectedBrief] = useState<ProjectBrief | null>(null)

  const query = (localSearch || globalSearch).trim().toLowerCase()

  const filteredBriefs = useMemo(() => {
    return MOCK_BRIEFS.filter((brief) => {
      const matchesStatus = activeStatus === 'all' || brief.status === activeStatus
      const matchesQuery =
        !query ||
        brief.title.toLowerCase().includes(query) ||
        brief.team.toLowerCase().includes(query) ||
        brief.track.toLowerCase().includes(query) ||
        brief.id.toLowerCase().includes(query)
      return matchesStatus && matchesQuery
    })
  }, [activeStatus, query])

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <Card variant="strong" padding="md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="w-full lg:max-w-[260px] xl:max-w-xs shrink-0">
            <Input
              type="search"
              placeholder="Filter by title, team, track, or ID..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Filter briefs"
              className="rounded-full"
            />
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#777780] mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Status:
            </span>
            {statusOptions.map((option) => {
              const isSelected = activeStatus === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setActiveStatus(option.value)}
                  className={[
                    'px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border cursor-pointer',
                    isSelected
                      ? 'bg-[#3A0F34] text-white border-[#3A0F34] shadow-[0_6px_16px_-8px_rgba(58,15,52,0.55)]'
                      : 'bg-white/70 text-[#704466] border-white hover:text-[#3A0F34] hover:bg-white',
                  ].join(' ')}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </Card>

      {/* Results Grid */}
      {filteredBriefs.length === 0 ? (
        <Card padding="lg" className="text-center">
          <h2 className="font-editorial text-2xl text-[#3A0F34]">
            No matching briefs
          </h2>
          <p className="mt-1.5 text-sm text-[#777780]">
            Try clearing your search term or selecting a different status filter.
          </p>
          <div className="mt-4 flex justify-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLocalSearch('')
                setActiveStatus('all')
              }}
            >
              Reset Filters
            </Button>
            <Button size="sm" onClick={openNewBrief}>
              Submit Brief
            </Button>
          </div>
        </Card>
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBriefs.map((brief) => {
            const meta = statusMeta[brief.status]
            return (
              <StaggerItem key={brief.id}>
                <Card hoverable padding="md" className="flex flex-col h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#777780]">
                        {brief.id} · {brief.team} · {brief.submittedAt}
                      </span>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <CardTitle editorial className="mt-2 text-[#3A0F34]">
                      {brief.title}
                    </CardTitle>
                    <CardDescription>{brief.summary}</CardDescription>
                  </CardHeader>

                  <CardContent className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#777780]">Clarity Score</span>
                      <span className="font-semibold text-[#3A0F34]">
                        {brief.score}/100
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#DDE3E8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3A0F34] via-[#704466] to-[#EAAA00]"
                        style={{ width: `${brief.score}%` }}
                      />
                    </div>
                  </CardContent>

                  <CardFooter className="mt-auto">
                    <Badge variant="pale">{brief.track}</Badge>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedBrief(brief)}
                      >
                        Quick View
                      </Button>
                      <Link to="/review">
                        <Button variant="outline" size="sm">
                          Review
                        </Button>
                      </Link>
                    </div>
                  </CardFooter>
                </Card>
              </StaggerItem>
            )
          })}
        </StaggerGrid>
      )}

      <Modal
        open={Boolean(selectedBrief)}
        onClose={() => setSelectedBrief(null)}
        title={selectedBrief?.title ?? 'Brief Preview'}
        description={
          selectedBrief ? `${selectedBrief.team} · ${selectedBrief.track}` : undefined
        }
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setSelectedBrief(null)}>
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
                  className="flex items-start gap-2.5 text-sm text-[#211A20] rounded-xl bg-white/70 border border-[#3A0F34]/[0.08] px-3.5 py-2.5"
                >
                  <Sparkles
                    className="h-4 w-4 text-[#EAAA00] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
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
