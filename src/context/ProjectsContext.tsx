import { useState } from 'react'
import type { ReactNode } from 'react'
import { MOCK_BRIEFS } from '../data/mockData'
import type { BriefStatus, ProjectBrief } from '../data/mockData'
import { ProjectsContext } from './useProjects'
import type { NewAnalysisInput } from './useProjects'

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<ProjectBrief[]>(MOCK_BRIEFS)
  const [savedIds, setSavedIds] = useState<string[]>([
    'BR-2027-01',
    'BR-2027-02',
  ])
  const [searchQuery, setSearchQuery] = useState('')

  const addAnalysis = (input: NewAnalysisInput): ProjectBrief => {
    const id = `BR-2027-0${projects.length + 1}`
    const wordCount = input.requestText.trim().split(/\s+/).filter(Boolean).length
    const computedScore = Math.min(96, Math.max(68, 72 + Math.floor(wordCount / 3)))
    const status: BriefStatus =
      computedScore >= 85 ? 'approved' : computedScore >= 75 ? 'needs-review' : 'in-progress'

    const created: ProjectBrief = {
      id,
      title: input.title.trim(),
      team: input.client.trim(),
      track: input.fileName ? `Doc: ${input.fileName}` : 'Client Brief',
      score: computedScore,
      status,
      submittedAt: 'Just now',
      summary: input.requestText.trim(),
      aiNotes: [
        'Primary objective and client stakeholder extracted into structured brief.',
        wordCount < 25
          ? 'Request is concise—confirm measurable success metrics before kickoff.'
          : 'Scope boundaries and deliverables are clearly articulated.',
        input.fileName
          ? `Attached reference document (${input.fileName}) indexed for evidence links.`
          : 'Consider attaching supporting specs or wireframes for deeper tracing.',
      ],
      criteria: [
        {
          label: 'Clarity & Scope',
          score: Math.min(98, computedScore + 2),
          feedback: 'Structured problem statement generated.',
        },
        {
          label: 'Technical Feasibility',
          score: Math.max(70, computedScore - 3),
          feedback: 'Deliverables mapped to realistic milestones.',
        },
        {
          label: 'Evidence Traceability',
          score: input.fileName ? 94 : 81,
          feedback: input.fileName
            ? 'Source document linked to requirements.'
            : 'Linked directly to client request text.',
        },
        {
          label: 'Demo Readiness',
          score: computedScore,
          feedback: 'Acceptance criteria drafted for review.',
        },
      ],
    }

    setProjects((prev) => [created, ...prev])
    setSavedIds((prev) => [created.id, ...prev])
    return created
  }

  const updateStatus = (id: string, status: BriefStatus) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status, submittedAt: 'Updated just now' } : p,
      ),
    )
  }

  const toggleSaved = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev],
    )
  }

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id))
    setSavedIds((prev) => prev.filter((item) => item !== id))
  }

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        savedIds,
        searchQuery,
        setSearchQuery,
        addAnalysis,
        updateStatus,
        toggleSaved,
        deleteProject,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  )
}
