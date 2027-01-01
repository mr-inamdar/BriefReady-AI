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

export const analysisApi = {
  getBaseUrl: () => API_BASE_URL,

  checkHealth: (): Promise<{ status: string; database: string }> =>
    requestJson<{ status: string; database: string }>('/health'),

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
