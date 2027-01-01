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

export const analysisApi = {
  getBaseUrl: () => API_BASE_URL,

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
