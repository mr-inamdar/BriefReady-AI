import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  Save,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { EditorSectionCard } from '../components/editor/EditorSectionCard'
import { Badge, Button, Modal } from '../components/ui'
import {
  briefEditorApi,
  createBlankDocument,
  formatBriefAsText,
  mergePreservingEdits,
} from '../services/briefEditorApi'
import { MOTION } from '../styles/tokens'
import { BRIEF_SECTIONS } from '../types/briefEditor'
import type {
  BriefDocument,
  BriefListItem,
  BriefSectionKey,
} from '../types/briefEditor'

const STORAGE_PREFIX = 'briefready-editor-draft:'

function loadLocalDraft(briefId: string): BriefDocument | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${briefId}`)
    if (!raw) return null
    return JSON.parse(raw) as BriefDocument
  } catch {
    return null
  }
}

function saveLocalDraft(doc: BriefDocument) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${doc.id}`, JSON.stringify(doc))
  } catch {
    // Ignore storage quota errors
  }
}

export function BriefEditorPage() {
  const { id } = useParams<{ id: string }>()
  const briefId = id ?? 'draft-new'

  const [doc, setDoc] = useState<BriefDocument>(
    () => loadLocalDraft(briefId) ?? createBlankDocument(briefId),
  )
  const [dirtyKeys, setDirtyKeys] = useState<Set<BriefSectionKey>>(() => new Set())
  const [isSaving, setIsSaving] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [apiNotice, setApiNotice] = useState<string | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  // Fetch initial brief from backend API if available, without overwriting local edits
  useEffect(() => {
    let cancelled = false
    if (briefId === 'draft-new') return

    const loadFromApi = async () => {
      try {
        const remote = await briefEditorApi.fetchBrief(briefId)
        if (cancelled) return
        setDoc((curr) => mergePreservingEdits(curr, remote, dirtyKeys))
        setApiNotice(null)
      } catch {
        if (!cancelled) {
          setApiNotice(
            `Backend endpoint (${briefEditorApi.getBaseUrl()}/briefs/${briefId}) not connected — editing local draft safely.`,
          )
        }
      }
    }

    void loadFromApi()
    return () => {
      cancelled = true
    }
  }, [briefId, dirtyKeys])

  // Auto-persist to localStorage on every change so edits are never lost
  useEffect(() => {
    saveLocalDraft(doc)
  }, [doc])

  const updateProseSection = (key: BriefSectionKey, value: string) => {
    setDirtyKeys((prev) => new Set(prev).add(key))
    setDoc((prev) => ({
      ...prev,
      [key]: value,
      updatedAt: new Date().toISOString(),
    }))
  }

  const updateListSection = (key: BriefSectionKey, items: BriefListItem[]) => {
    setDirtyKeys((prev) => new Set(prev).add(key))
    setDoc((prev) => ({
      ...prev,
      [key]: items,
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleSaveDraft = async () => {
    setIsSaving(true)
    setApiNotice(null)
    saveLocalDraft(doc)

    try {
      const saved = await briefEditorApi.saveDraft(doc.id, doc)
      setDoc((curr) => mergePreservingEdits(curr, saved, dirtyKeys))
      setSaveNotice('Draft saved to server')
    } catch {
      setSaveNotice('Draft saved locally')
    } finally {
      setIsSaving(false)
      setTimeout(() => setSaveNotice(null), 2800)
    }
  }

  const handleGenerateUpdated = async () => {
    setIsGenerating(true)
    setApiNotice(null)

    try {
      const generated = await briefEditorApi.generateUpdatedBrief(doc.id, doc)
      setDoc((curr) => mergePreservingEdits(curr, generated, dirtyKeys))
      setSaveNotice('Brief updated (your edits preserved)')
      setTimeout(() => setSaveNotice(null), 3200)
    } catch {
      setApiNotice(
        `Unable to reach POST ${briefEditorApi.getBaseUrl()}/briefs/${doc.id}/generate. Your existing edits remain untouched.`,
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopyContent = async () => {
    const formatted = formatBriefAsText(doc)
    try {
      await navigator.clipboard.writeText(formatted)
    } catch {
      // Clipboard fallback ignored if blocked
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }

  const handleDownloadPdf = () => {
    window.print()
  }

  return (
    <div className="space-y-6">
      {/* Floating Frosted Glass Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: MOTION.easeOut }}
        className="print:hidden sticky top-[calc(var(--navbar-height)+12px)] z-30 rounded-2xl bg-white/75 backdrop-blur-2xl border border-white/95 px-4 sm:px-5 py-3 shadow-[0_18px_44px_-16px_rgba(58,15,52,0.2),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#3A0F34] text-[#EAAA00]">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#3A0F34]">
              {doc.title || 'Untitled Project Brief'}
            </p>
            <p className="text-[11px] text-[#777780]">
              {dirtyKeys.size > 0
                ? `${dirtyKeys.size} edited section${dirtyKeys.size > 1 ? 's' : ''}`
                : 'Auto-backed up locally'}
            </p>
          </div>

          <AnimatePresence>
            {saveNotice && (
              <motion.span
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.2, ease: MOTION.easeOut }}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700/10 border border-emerald-700/20 px-2.5 py-1 text-[11px] font-medium text-emerald-900"
              >
                <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                {saveNotice}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            isLoading={isSaving}
            leftIcon={<Save className="h-3.5 w-3.5 text-[#3A0F34]" />}
            onClick={() => void handleSaveDraft()}
          >
            Save Draft
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => setIsPreviewOpen(true)}
          >
            Preview
          </Button>
          <Button
            variant="accent"
            size="sm"
            isLoading={isGenerating}
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => void handleGenerateUpdated()}
            className="font-semibold"
          >
            Generate Updated Brief
          </Button>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={
              copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )
            }
            onClick={() => void handleCopyContent()}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5 text-[#EAAA00]" />}
            onClick={handleDownloadPdf}
          >
            Download PDF
          </Button>
        </div>
      </motion.div>

      {/* API Connection Notice (honest status when backend is offline) */}
      <AnimatePresence>
        {apiNotice && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="print:hidden rounded-2xl bg-[#EAAA00]/14 border border-[#EAAA00]/40 px-4 py-3 text-xs text-[#5C3F00] flex items-center justify-between gap-3"
          >
            <span>{apiNotice}</span>
            <button
              type="button"
              onClick={() => setApiNotice(null)}
              className="font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left: Sticky Document Outline */}
        <aside
          aria-label="Document outline"
          className="print:hidden hidden xl:block xl:col-span-3 sticky top-36 rounded-[22px] bg-white/65 backdrop-blur-2xl border border-white/90 p-4 shadow-[0_12px_32px_-16px_rgba(58,15,52,0.12)]"
        >
          <p className="px-2.5 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#704466]">
            Document Sections
          </p>
          <nav className="space-y-0.5">
            {BRIEF_SECTIONS.map((sec) => (
              <a
                key={sec.key}
                href={`#section-${sec.key}`}
                className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs text-[#704466] hover:text-[#3A0F34] hover:bg-white/80 transition-colors"
              >
                <span className="truncate">
                  <span className="font-semibold text-[#EAAA00] mr-1.5">
                    {sec.number}
                  </span>
                  {sec.title}
                </span>
                {dirtyKeys.has(sec.key) && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#EAAA00] shrink-0"
                    title="Edited"
                  />
                )}
              </a>
            ))}
          </nav>
        </aside>

        {/* Center: Apple Pages-Style Document Sheet */}
        <div className="xl:col-span-9 space-y-5 print-document">
          {/* Document Cover Header */}
          <div className="rounded-[26px] bg-white/82 backdrop-blur-2xl border border-white p-6 sm:p-8 shadow-[0_18px_48px_-18px_rgba(58,15,52,0.14),inset_0_1px_0_rgba(255,255,255,1)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="marigold" dot>
                BriefReady Document
              </Badge>
              <span className="text-xs text-[#777780]">
                ID: {doc.id}
              </span>
            </div>

            <input
              type="text"
              value={doc.title}
              onChange={(e) =>
                setDoc((prev) => ({
                  ...prev,
                  title: e.target.value,
                  updatedAt: new Date().toISOString(),
                }))
              }
              aria-label="Brief document title"
              placeholder="Project Brief Title"
              className="w-full bg-transparent font-editorial text-4xl sm:text-5xl leading-tight text-[#3A0F34] placeholder:text-[#777780]/50 focus:outline-none border-b border-transparent focus:border-[#EAAA00] pb-1 transition-colors"
            />

            <div className="flex flex-wrap items-center gap-2 text-sm text-[#704466]">
              <span className="font-medium">Client:</span>
              <input
                type="text"
                value={doc.clientName}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    clientName: e.target.value,
                    updatedAt: new Date().toISOString(),
                  }))
                }
                aria-label="Client name"
                placeholder="Client Name"
                className="bg-transparent font-medium text-[#3A0F34] focus:outline-none border-b border-transparent focus:border-[#3A0F34]/35 px-1"
              />
            </div>
          </div>

          {/* 12 Editable Sections */}
          {BRIEF_SECTIONS.map((section) => (
            <EditorSectionCard
              key={section.key}
              section={section}
              value={doc[section.key]}
              isDirty={dirtyKeys.has(section.key)}
              onChangeProse={(next) => updateProseSection(section.key, next)}
              onChangeList={(next) => updateListSection(section.key, next)}
            />
          ))}
        </div>
      </div>

      {/* Document Preview Modal */}
      <Modal
        open={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={doc.title || 'Project Brief Preview'}
        description={`Client: ${doc.clientName} · Formatted BriefReady Document`}
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setIsPreviewOpen(false)}>
              Close
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Copy className="h-3.5 w-3.5" />}
              onClick={() => void handleCopyContent()}
            >
              {copied ? 'Copied' : 'Copy Text'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5 text-[#EAAA00]" />}
              onClick={handleDownloadPdf}
            >
              Download PDF
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          {BRIEF_SECTIONS.map((section) => {
            const val = doc[section.key]
            return (
              <div
                key={section.key}
                className="border-b border-[#3A0F34]/[0.08] pb-4 last:border-b-0"
              >
                <h3 className="font-editorial text-xl text-[#3A0F34]">
                  <span className="text-[#EAAA00] mr-2">{section.number}</span>
                  {section.title}
                </h3>
                {typeof val === 'string' ? (
                  <p className="mt-1.5 text-sm text-[#211A20] leading-relaxed whitespace-pre-wrap">
                    {val.trim() || 'No content added yet.'}
                  </p>
                ) : val.length === 0 ? (
                  <p className="mt-1.5 text-xs italic text-[#777780]">
                    No items added yet.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 list-disc pl-5 text-sm text-[#211A20]">
                    {val.map((item) => (
                      <li key={item.id}>{item.text}</li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      </Modal>
    </div>
  )
}
