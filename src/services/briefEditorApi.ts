import { BRIEF_SECTIONS } from '../types/briefEditor'
import type { BriefDocument, BriefSectionKey } from '../types/briefEditor'

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ??
  '/api'

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    throw new Error(`API ${response.status}: ${response.statusText}`)
  }

  return (await response.json()) as T
}

export function createBlankDocument(id = 'draft-new'): BriefDocument {
  return {
    id,
    title: 'Untitled Project Brief',
    clientName: 'Client Name',
    updatedAt: new Date().toISOString(),
    overview: '',
    objectives: [],
    functionalRequirements: [],
    nonFunctionalRequirements: [],
    deliverables: [],
    scope: '',
    assumptions: [],
    dependencies: [],
    timeline: '',
    risks: [],
    acceptanceCriteria: [],
    pendingDecisions: [],
  }
}

/**
 * Merges a newly generated brief from the backend with the user's current document,
 * preserving every section the user has manually edited (dirtyKeys) so edits are never lost.
 */
export function mergePreservingEdits(
  current: BriefDocument,
  generated: BriefDocument,
  dirtyKeys: Set<BriefSectionKey>,
): BriefDocument {
  const merged: BriefDocument = {
    ...generated,
    title: current.title || generated.title,
    clientName: current.clientName || generated.clientName,
    updatedAt: new Date().toISOString(),
  }

  for (const section of BRIEF_SECTIONS) {
    if (dirtyKeys.has(section.key)) {
      // Preserve user's local edits verbatim
      ;(merged[section.key] as BriefDocument[BriefSectionKey]) = current[section.key]
    }
  }

  return merged
}

export function formatBriefAsText(doc: BriefDocument): string {
  const lines: string[] = [
    `# ${doc.title}`,
    `Client: ${doc.clientName}`,
    '',
  ]

  for (const section of BRIEF_SECTIONS) {
    lines.push(`## ${section.number}. ${section.title}`)
    const value = doc[section.key]
    if (typeof value === 'string') {
      lines.push(value.trim() || '_No content yet._')
    } else if (value.length === 0) {
      lines.push('_No items yet._')
    } else {
      for (const item of value) {
        lines.push(`- ${item.text}`)
      }
    }
    lines.push('')
  }

  return lines.join('\n')
}

export const briefEditorApi = {
  getBaseUrl: () => API_BASE_URL,

  fetchBrief: (briefId: string): Promise<BriefDocument> =>
    requestJson<BriefDocument>(`/briefs/${encodeURIComponent(briefId)}`),

  saveDraft: (briefId: string, doc: BriefDocument): Promise<BriefDocument> =>
    requestJson<BriefDocument>(`/briefs/${encodeURIComponent(briefId)}/draft`, {
      method: 'PUT',
      body: JSON.stringify(doc),
    }),

  generateUpdatedBrief: (
    briefId: string,
    doc: BriefDocument,
  ): Promise<BriefDocument> =>
    requestJson<BriefDocument>(`/briefs/${encodeURIComponent(briefId)}/generate`, {
      method: 'POST',
      body: JSON.stringify(doc),
    }),
}
