import { createContext, useContext } from 'react'
import type { BriefStatus, ProjectBrief } from '../data/mockData'

export interface NewAnalysisInput {
  title: string
  client: string
  requestText: string
  fileName?: string
  file?: File
}

export interface ProjectsContextValue {
  projects: ProjectBrief[]
  savedIds: string[]
  searchQuery: string
  setSearchQuery: (q: string) => void
  addAnalysis: (input: NewAnalysisInput) => Promise<ProjectBrief>
  updateStatus: (id: string, status: BriefStatus) => void
  toggleSaved: (id: string) => void
  deleteProject: (id: string) => void
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null)

export function useProjects() {
  const ctx = useContext(ProjectsContext)
  if (!ctx) {
    throw new Error('useProjects must be used within a ProjectsProvider')
  }
  return ctx
}
