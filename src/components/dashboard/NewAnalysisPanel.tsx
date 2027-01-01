import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, FormEvent } from 'react'
import { useProjects } from '../../context/useProjects'
import type { ProjectBrief } from '../../data/mockData'
import { MOTION } from '../../styles/tokens'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from '../ui'

export interface NewAnalysisPanelProps {
  onAnalysisComplete?: (brief: ProjectBrief) => void
  compact?: boolean
}

export function NewAnalysisPanel({
  onAnalysisComplete,
  compact = false,
}: NewAnalysisPanelProps) {
  const { addAnalysis } = useProjects()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [client, setClient] = useState('')
  const [requestText, setRequestText] = useState('')
  const [fileName, setFileName] = useState<string | undefined>(undefined)
  const [attachedFile, setAttachedFile] = useState<File | undefined>(undefined)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnalysing, setIsAnalysing] = useState(false)
  const [error, setError] = useState('')
  const [completedBrief, setCompletedBrief] = useState<ProjectBrief | null>(null)

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setFileName(file.name)
      setAttachedFile(file)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) {
      setFileName(file.name)
      setAttachedFile(file)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim() || !client.trim() || !requestText.trim()) {
      setError('Please enter a project title, client name, and client request.')
      return
    }
    setError('')
    setCompletedBrief(null)
    setIsAnalysing(true)

    try {
      const created = await addAnalysis({
        title,
        client,
        requestText,
        fileName,
        file: attachedFile,
      })
      setCompletedBrief(created)
      setTitle('')
      setClient('')
      setRequestText('')
      setFileName(undefined)
      setAttachedFile(undefined)
      if (fileInputRef.current) fileInputRef.current.value = ''
      onAnalysisComplete?.(created)
    } finally {
      setIsAnalysing(false)
    }
  }

  return (
    <Card variant="strong" padding="lg" className="relative overflow-hidden">
      {/* Subtle decorative corner glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#EAAA00]/14 blur-3xl"
      />

      <CardHeader className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="aubergine" dot>
            New Analysis
          </Badge>
          <span className="text-xs font-medium text-[#704466]">
            Instant brief synthesis
          </span>
        </div>
        <CardTitle editorial className="mt-2 text-[#3A0F34]">
          Turn a client request into a structured brief
        </CardTitle>
        <CardDescription>
          Paste an unstructured request and optionally attach a supporting document to
          generate a clarity score and actionable brief.
        </CardDescription>
      </CardHeader>

      <CardContent className="relative mt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Project Title"
              placeholder="e.g. PulseCare Triage Portal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isAnalysing}
            />
            <Input
              label="Client Name"
              placeholder="e.g. Northstar Health"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              disabled={isAnalysing}
            />
          </div>

          <Textarea
            label="Client Request"
            placeholder="Paste the email, meeting notes, or raw project request here..."
            rows={compact ? 4 : 6}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            disabled={isAnalysing}
            hint={`${requestText.trim().split(/\s+/).filter(Boolean).length} words`}
          />

          {/* Document Upload Dropzone */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium tracking-wide text-[#3A0F34]">
              Document Upload (Optional)
            </span>
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={[
                'rounded-2xl border border-dashed p-4 transition-all duration-200 flex flex-col sm:flex-row items-center justify-between gap-3',
                isDragging
                  ? 'border-[#3A0F34] bg-[#3A0F34]/[0.06]'
                  : 'border-[#3A0F34]/20 bg-white/55 hover:border-[#3A0F34]/35',
              ].join(' ')}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md"
                onChange={handleFileChange}
                className="sr-only"
                id="new-analysis-file"
                disabled={isAnalysing}
              />

              {fileName ? (
                <div className="flex items-center justify-between w-full gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3A0F34] text-[#EAAA00]">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#3A0F34]">
                        {fileName}
                      </p>
                      <p className="text-[11px] text-[#777780]">
                        Attached for evidence extraction
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFileName(undefined)
                      setAttachedFile(undefined)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    aria-label="Remove attached file"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#704466] hover:text-[#3A0F34] border border-[#3A0F34]/12 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 text-center sm:text-left">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DDE3E8]/80 text-[#3A0F34]">
                      <UploadCloud className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#211A20]">
                        Drop a brief PDF, DOCX, or Markdown file
                      </p>
                      <p className="text-xs text-[#777780]">
                        Or browse from your computer
                      </p>
                    </div>
                  </div>
                  <label
                    htmlFor="new-analysis-file"
                    className="inline-flex items-center justify-center h-8.5 px-4 rounded-full text-xs font-medium bg-white text-[#3A0F34] border border-[#3A0F34]/15 hover:bg-[#F7F4EF] transition-colors cursor-pointer shrink-0 shadow-sm"
                  >
                    Choose File
                  </label>
                </>
              )}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          {/* Animated Loading Indicator */}
          <AnimatePresence>
            {isAnalysing && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: MOTION.easeOut }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl bg-[#3A0F34] text-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Loader2
                        className="h-4 w-4 animate-spin text-[#EAAA00]"
                        aria-hidden="true"
                      />
                      Extracting objectives, scope &amp; clarity signals...
                    </span>
                    <span className="text-[#F3C84B]">BriefReady AI</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <motion.div
                      initial={{ width: '12%' }}
                      animate={{ width: '92%' }}
                      transition={{ duration: 1.0, ease: MOTION.easeOut }}
                      className="h-full rounded-full bg-gradient-to-r from-[#EAAA00] to-[#FDE68A]"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Completion Banner */}
          <AnimatePresence>
            {completedBrief && !isAnalysing && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: MOTION.easeOut }}
                className="rounded-2xl bg-emerald-700/10 border border-emerald-700/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <strong>{completedBrief.title}</strong> analysed ({completedBrief.score}
                  /100) and added to Recent Projects.
                </span>
                <Badge variant="success">Saved to Briefs</Badge>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-end pt-2">
            <Button
              type="submit"
              variant="accent"
              size="lg"
              isLoading={isAnalysing}
              leftIcon={<Sparkles className="h-4 w-4" />}
              className="font-semibold"
            >
              {isAnalysing ? 'Analysing Request...' : 'Analyse'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
