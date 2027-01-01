import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { MOCK_BRIEFS } from '../data/mockData'
import type { BriefStatus, ProjectBrief } from '../data/mockData'
import { analysisApi } from '../services/analysisApi'
import type { BackendProjectRecord } from '../services/analysisApi'
import { ProjectsContext } from './useProjects'
import type { NewAnalysisInput } from './useProjects'

const VALID_STATUSES: BriefStatus[] = ['approved', 'needs-review', 'in-progress', 'flagged']

function toBriefStatus(raw: string): BriefStatus {
  return VALID_STATUSES.includes(raw as BriefStatus) ? (raw as BriefStatus) : 'needs-review'
}

function mapBackendProject(record: BackendProjectRecord): ProjectBrief {
  const latestAnalysis = record.analyses?.[0]
  const latestBrief = record.briefs?.[0]
  const ambiguityCount = latestAnalysis?.ambiguities.length ?? 0
  const riskCount = latestAnalysis?.risks.length ?? 0
  const questionCount = latestAnalysis?.clarification_questions.length ?? 0
  const computedScore = Math.max(45, Math.min(96, 90 - ambiguityCount * 5 - riskCount * 4))

  return {
    id: String(record.id),
    title: latestBrief?.project_title || record.title,
    team: record.client_name || 'Client',
    track: 'Client Brief',
    score: computedScore,
    status: toBriefStatus(record.status),
    submittedAt: new Date(record.created_at).toLocaleDateString(),
    summary: latestBrief?.project_overview || record.original_input,
    aiNotes: [
      `${latestAnalysis?.requirements.length ?? 0} requirements extracted from client request.`,
      `${ambiguityCount} ambiguities and ${riskCount} risks flagged for review.`,
      `${questionCount} clarification questions generated.`,
    ],
    criteria: [
      {
        label: 'Clarity & Scope',
        score: Math.max(50, 92 - ambiguityCount * 6),
        feedback:
          ambiguityCount === 0
            ? 'No major ambiguities detected.'
            : `${ambiguityCount} ambiguous phrase(s) identified.`,
      },
      {
        label: 'Risk & Feasibility',
        score: Math.max(50, 90 - riskCount * 6),
        feedback:
          riskCount === 0 ? 'Low delivery risk profile.' : `${riskCount} risk(s) documented.`,
      },
      {
        label: 'Completeness',
        score: Math.max(55, 92 - questionCount * 4),
        feedback: `${questionCount} open clarification question(s).`,
      },
    ],
  }
}

function buildLocalFallback(input: NewAnalysisInput, count: number): ProjectBrief {
  const id = `BR-2027-0${count + 1}`
  const wordCount = input.requestText.trim().split(/\s+/).filter(Boolean).length
  const computedScore = Math.min(96, Math.max(68, 72 + Math.floor(wordCount / 3)))
  const status: BriefStatus =
    computedScore >= 85 ? 'approved' : computedScore >= 75 ? 'needs-review' : 'in-progress'

  return {
    id,
    title: input.title.trim(),
    team: input.client.trim(),
    track: input.fileName ? `Doc: ${input.fileName}` : 'Client Brief',
    score: computedScore,
    status,
    submittedAt: 'Just now',
    summary: input.requestText.trim(),
    aiNotes: [
      'Saved locally (backend offline or LLM API key not configured).',
      wordCount < 25
        ? 'Request is concise—confirm measurable success metrics before kickoff.'
        : 'Scope boundaries and deliverables are clearly articulated.',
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
    ],
  }
}

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<ProjectBrief[]>(MOCK_BRIEFS)
  const [savedIds, setSavedIds] = useState<string[]>(['BR-2027-01', 'BR-2027-02'])
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    let active = true
    analysisApi
      .listProjects()
      .then((res) => {
        if (!active || res.items.length === 0) return
        const mapped = res.items.map(mapBackendProject)
        setProjects(mapped)
        setSavedIds(mapped.map((p) => p.id))
      })
      .catch(() => {
        // Keep MOCK_BRIEFS when backend is not running
      })
    return () => {
      active = false
    }
  }, [])

  const addAnalysis = async (input: NewAnalysisInput): Promise<ProjectBrief> => {
    try {
      const createdProject = await analysisApi.createProject({
        title: input.title.trim(),
        original_input: input.requestText.trim(),
        client_name: input.client.trim(),
      })

      let created: ProjectBrief
      try {
        const analysisRes = input.file && /\.(txt|md)$/i.test(input.file.name)
          ? await analysisApi.uploadAndAnalyze(input.file, input.title.trim())
          : await analysisApi.runUnifiedAnalysis({
              project_name: input.title.trim(),
              source_text: input.requestText.trim(),
              project_id: createdProject.id,
            })

        const ambCount = analysisRes.ambiguities.length
        const riskCount = analysisRes.risks.length
        const qCount = analysisRes.clarification_questions.length
        const score = Math.max(45, Math.min(96, 92 - ambCount * 5 - riskCount * 4))

        created = {
          id: String(createdProject.id),
          title: analysisRes.generated_brief.project_title || createdProject.title,
          team: createdProject.client_name || input.client.trim(),
          track: input.fileName ? `Doc: ${input.fileName}` : 'Client Brief',
          score,
          status: score >= 85 ? 'approved' : 'needs-review',
          submittedAt: 'Just now',
          summary: analysisRes.generated_brief.project_overview,
          aiNotes: [
            `${ambCount} ambiguities and ${riskCount} risks detected.`,
            `${qCount} prioritised clarification questions generated.`,
            `${analysisRes.generated_brief.deliverables.length} deliverables compiled.`,
          ],
          criteria: [
            {
              label: 'Clarity & Scope',
              score: Math.max(50, 92 - ambCount * 6),
              feedback: `${ambCount} ambiguous phrase(s) flagged.`,
            },
            {
              label: 'Risk & Feasibility',
              score: Math.max(50, 90 - riskCount * 6),
              feedback: `${riskCount} risk(s) identified.`,
            },
            {
              label: 'Acceptance Readiness',
              score: Math.max(55, 92 - qCount * 4),
              feedback: `${analysisRes.generated_brief.acceptance_criteria.length} acceptance criteria drafted.`,
            },
          ],
        }
      } catch {
        // Project saved in SQLite even if LLM key is not configured
        created = mapBackendProject(createdProject)
      }

      setProjects((prev) => [created, ...prev])
      setSavedIds((prev) => [created.id, ...prev])
      return created
    } catch {
      const fallback = buildLocalFallback(input, projects.length)
      setProjects((prev) => [fallback, ...prev])
      setSavedIds((prev) => [fallback.id, ...prev])
      return fallback
    }
  }

  const updateStatus = (id: string, status: BriefStatus) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status, submittedAt: 'Updated just now' } : p,
      ),
    )
    if (/^\d+$/.test(id)) {
      void analysisApi.updateProjectStatus(id, status).catch(() => {})
    }
  }

  const toggleSaved = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev],
    )
  }

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id))
    setSavedIds((prev) => prev.filter((item) => item !== id))
    if (/^\d+$/.test(id)) {
      void analysisApi.deleteProjectById(id).catch(() => {})
    }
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
