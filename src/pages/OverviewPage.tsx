import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderKanban,
  Sparkles,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { NewAnalysisPanel } from '../components/dashboard/NewAnalysisPanel'
import { RecentProjectsTable } from '../components/dashboard/RecentProjectsTable'
import {
  AnimatedCounter,
  Badge,
  Button,
  Card,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import { useProjects } from '../context/useProjects'

export function OverviewPage() {
  const { projects, savedIds, searchQuery } = useProjects()

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.team.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q),
    )
  }, [projects, searchQuery])

  const totalProjects = projects.length
  const analysesCompleted = projects.filter((p) => p.status !== 'in-progress').length
  const pendingClarifications = projects.filter(
    (p) => p.status === 'needs-review' || p.status === 'flagged',
  ).length
  const briefsGenerated = savedIds.length + 12

  const statCards = [
    {
      label: 'Total Projects',
      value: totalProjects,
      helper: 'Active in workspace',
      icon: FolderKanban,
    },
    {
      label: 'Analyses Completed',
      value: analysesCompleted,
      helper: 'Structured & scored',
      icon: CheckCircle2,
    },
    {
      label: 'Pending Clarifications',
      value: pendingClarifications,
      helper: 'Awaiting client input',
      icon: Clock,
    },
    {
      label: 'Briefs Generated',
      value: briefsGenerated,
      helper: 'Ready for kickoff',
      icon: FileCheck2,
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <Reveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <Badge variant="marigold" dot>
              BriefReady Dashboard
            </Badge>
            <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.05] tracking-[-0.015em] text-[#3A0F34]">
              Good morning. Let’s bring clarity to your projects.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/new-analysis">
              <Button
                variant="accent"
                size="md"
                leftIcon={<Sparkles className="h-4 w-4" />}
                className="font-semibold"
              >
                New Analysis
              </Button>
            </Link>
            <Link to="/projects">
              <Button
                variant="secondary"
                size="md"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                My Projects
              </Button>
            </Link>
          </div>
        </div>
      </Reveal>

      {/* 4 Animated KPI Glass Cards */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <StaggerItem key={stat.label}>
              <Card variant="strong" hoverable padding="md" className="h-full">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#704466]">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-editorial text-5xl leading-none text-[#3A0F34]">
                      <AnimatedCounter value={stat.value} />
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#3A0F34] text-[#EAAA00] shadow-sm">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                </div>
                <p className="mt-3.5 text-xs text-[#777780]">{stat.helper}</p>
              </Card>
            </StaggerItem>
          )
        })}
      </StaggerGrid>

      {/* Recent Projects Table */}
      <Reveal delay={0.05}>
        <RecentProjectsTable projects={filteredProjects} />
      </Reveal>

      {/* New Analysis Glass Input Panel */}
      <Reveal delay={0.08}>
        <NewAnalysisPanel compact />
      </Reveal>
    </div>
  )
}
