import { Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RecentProjectsTable } from '../components/dashboard/RecentProjectsTable'
import { Button, Card, Input } from '../components/ui'
import { useProjects } from '../context/useProjects'
import type { BriefStatus } from '../data/mockData'

const statusOptions: { value: 'all' | BriefStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'approved', label: 'Brief Ready' },
  { value: 'needs-review', label: 'Needs Clarification' },
  { value: 'in-progress', label: 'Analysing' },
  { value: 'flagged', label: 'Scope Risk' },
]

export function ProjectsPage() {
  const { projects, searchQuery } = useProjects()
  const [localSearch, setLocalSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | BriefStatus>('all')

  const query = (localSearch || searchQuery).trim().toLowerCase()

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter
      const matchesQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.team.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query)
      return matchesStatus && matchesQuery
    })
  }, [projects, statusFilter, query])

  return (
    <div className="space-y-6">
      <Card variant="strong" padding="md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="w-full lg:max-w-xs">
            <Input
              type="search"
              placeholder="Filter projects or clients..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Filter projects"
              className="rounded-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#704466] mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Status:
            </span>
            {statusOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={[
                  'px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer',
                  statusFilter === option.value
                    ? 'bg-[#3A0F34] text-white border-[#3A0F34]'
                    : 'bg-white/75 text-[#704466] border-white hover:bg-white hover:text-[#3A0F34]',
                ].join(' ')}
              >
                {option.label}
              </button>
            ))}
            <Link to="/new-analysis" className="ml-auto lg:ml-2">
              <Button variant="accent" size="sm">
                New Analysis
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      <RecentProjectsTable
        projects={filtered}
        title="My Projects"
        subtitle="All client requests and structured briefs across your workspace."
      />
    </div>
  )
}
