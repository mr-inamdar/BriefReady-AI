import type {
  AnalysisFinding,
  AnalysisResult,
  UpdateFindingPayload,
} from '../types/analysis'

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  '/api'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    throw new ApiError(
      `API request failed (${response.status} ${response.statusText})`,
      response.status,
    )
  }

  return (await response.json()) as T
}

export interface SharedContractRequirement {
  id: string
  description: string
  category: string
  evidence: string
  status: string
}

export interface SharedContractAmbiguity {
  id: string
  phrase: string
  reason: string
  suggestion: string
}

export interface SharedContractResponse {
  project_summary: string
  requirements: SharedContractRequirement[]
  ambiguities: SharedContractAmbiguity[]
  missing_information: Record<string, unknown>[]
  conflicts: Record<string, unknown>[]
  risks: Record<string, unknown>[]
  clarification_questions: Record<string, unknown>[]
}

export interface BackendProjectRecord {
  id: number
  title: string
  original_input: string
  client_name?: string | null
  notes?: string | null
  status: string
  created_at: string
  updated_at: string
  analyses?: Array<{
    id: number
    requirements: Array<{ id: number; description: string }>
    ambiguities: Array<{ id: number; original_phrase: string }>
    risks: Array<{ id: number; title: string }>
    clarification_questions: Array<{ id: number; question_text: string }>
  }>
  briefs?: Array<{
    id: number
    project_title: string
    project_overview: string
  }>
}

export interface UnifiedAnalysisApiResponse {
  project_id?: number | null
  saved_analysis_id?: number | null
  saved_brief_id?: number | null
  project_name?: string | null
  model_used: string
  ambiguities: Array<{ original_phrase: string; reason: string }>
  risks: Array<{ title: string; severity: string }>
  clarification_questions: Array<{ question_text: string; priority: string }>
  generated_brief: {
    project_title: string
    project_overview: string
    deliverables: string[]
    acceptance_criteria: string[]
  }
}

export const analysisApi = {
  getBaseUrl: () => API_BASE_URL,

  checkHealth: (): Promise<{ status: string; database: string }> =>
    requestJson<{ status: string; database: string }>('/health'),

  listProjects: (): Promise<{ items: BackendProjectRecord[]; total: number }> =>
    requestJson<{ items: BackendProjectRecord[]; total: number }>('/projects'),

  createProject: (payload: {
    title: string
    original_input: string
    client_name?: string
  }): Promise<BackendProjectRecord> =>
    requestJson<BackendProjectRecord>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProjectStatus: (projectId: string, status: string): Promise<BackendProjectRecord> =>
    requestJson<BackendProjectRecord>(`/projects/${encodeURIComponent(projectId)}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  deleteProjectById: (projectId: string): Promise<void> =>
    fetch(`${API_BASE_URL}/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    }).then((res) => {
      if (!res.ok) {
        throw new ApiError(`API request failed (${res.status} ${res.statusText})`, res.status)
      }
    }),

  runUnifiedAnalysis: (payload: {
    project_name?: string
    source_text: string
    project_id?: number
  }): Promise<UnifiedAnalysisApiResponse> =>
    requestJson<UnifiedAnalysisApiResponse>('/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadAndAnalyze: async (
    file: File,
    projectName?: string,
  ): Promise<UnifiedAnalysisApiResponse> => {
    const formData = new FormData()
    formData.append('file', file)
    if (projectName) formData.append('project_name', projectName)

    const response = await fetch(`${API_BASE_URL}/analyze/upload`, {
      method: 'POST',
      body: formData,
    })
    if (!response.ok) {
      throw new ApiError(
        `API request failed (${response.status} ${response.statusText})`,
        response.status,
      )
    }
    return (await response.json()) as UnifiedAnalysisApiResponse
  },

  analyzeSharedContract: (payload: {
    project_name?: string
    source_text: string
  }): Promise<SharedContractResponse> =>
    requestJson<SharedContractResponse>('/analyze/contract', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  fetchAnalysisById: (analysisId: string): Promise<AnalysisResult> =>
    requestJson<AnalysisResult>(`/analyses/${encodeURIComponent(analysisId)}`),

  fetchLatestAnalysis: (): Promise<AnalysisResult> =>
    requestJson<AnalysisResult>('/analyses/latest'),

  updateFinding: (
    analysisId: string,
    findingId: string,
    payload: UpdateFindingPayload,
  ): Promise<AnalysisFinding> =>
    requestJson<AnalysisFinding>(
      `/analyses/${encodeURIComponent(analysisId)}/findings/${encodeURIComponent(findingId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),
}
