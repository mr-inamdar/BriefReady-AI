export type PriorityLevel = 'high' | 'medium' | 'low'

export type FindingCategory =
  | 'requirement'
  | 'ambiguity'
  | 'missing'
  | 'conflict'
  | 'risk'
  | 'question'

export interface EvidenceLink {
  sourceSentence: string
  highlightedPhrase: string
  aiExplanation: string
  whyClarificationNeeded: string
  documentRef?: string
}

export interface AnalysisFinding {
  id: string
  category: FindingCategory
  title: string
  description: string
  priority: PriorityLevel
  reviewed: boolean
  resolved: boolean
  evidence: EvidenceLink
}

export interface ProjectSummaryData {
  overview: string
  targetAudience: string
  primaryGoal: string
  estimatedScope: string
}

export interface AnalysisResult {
  id: string
  projectTitle: string
  clientName: string
  analyzedAt: string
  clarityScore: number
  originalRequest: string
  summary: ProjectSummaryData
  findings: AnalysisFinding[]
}

export interface UpdateFindingPayload {
  title?: string
  description?: string
  reviewed?: boolean
  resolved?: boolean
}
