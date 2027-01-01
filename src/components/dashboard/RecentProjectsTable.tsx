import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  CheckCircle2,
  Eye,
  FileEdit,
  MoreHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProjects } from '../../context/useProjects'
import type { BriefStatus, ProjectBrief } from '../../data/mockData'
import { MOTION } from '../../styles/tokens'
import { Badge, Button, Card, Modal } from '../ui'
import type { BadgeVariant } from '../ui'

const statusMeta: Record<BriefStatus, { label: string; variant: BadgeVariant }> = {
  approved: { label: 'Brief Ready', variant: 'success' },
  'needs-review': { label: 'Needs Clarification', variant: 'warning' },
  'in-progress': { label: 'Analysing', variant: 'info' },
  flagged: { label: 'Scope Risk', variant: 'danger' },
}

export interface RecentProjectsTableProps {
  projects: ProjectBrief[]
  title?: string
  subtitle?: string
}

export function RecentProjectsTable({
  projects,
  title = 'Recent Projects',
  subtitle = 'Live overview of client briefs, clarity scores, and review status.',
}: RecentProjectsTableProps) {
  const navigate = useNavigate()
  const { savedIds, updateStatus, toggleSaved, deleteProject } = useProjects()
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [selectedBrief, setSelectedBrief] = useState<ProjectBrief | null>(null)

  useEffect(() => {
    if (!openMenuId) return
    const handleClickOutside = () => setOpenMenuId(null)
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null)
    }
    window.addEventListener('click', handleClickOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      window.removeEventListener('click', handleClickOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [openMenuId])

  return (
    <>
      <Card variant="strong" padding="none" className="overflow-visible">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-5 border-b border-[#3A0F34]/[0.08]">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl leading-none text-[#3A0F34]">
              {title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#777780]">{subtitle}</p>
          </div>
          <Badge variant="pale">{projects.length} projects</Badge>
        </div>

        {projects.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-editorial text-2xl text-[#3A0F34]">No projects found</p>
            <p className="mt-1 text-sm text-[#777780]">
              Try adjusting your search or run a new analysis above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#3A0F34]/[0.08] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466] bg-white/40">
                  <th scope="col" className="py-3.5 pl-5 sm:pl-7 pr-3">
                    Project Name
                  </th>
                  <th scope="col" className="py-3.5 px-3">
                    Client
                  </th>
                  <th scope="col" className="py-3.5 px-3 hidden sm:table-cell">
                    Last Updated
                  </th>
                  <th scope="col" className="py-3.5 px-3">
                    Analysis Status
                  </th>
                  <th scope="col" className="py-3.5 pl-3 pr-5 sm:pr-7 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3A0F34]/[0.06] text-sm">
                {projects.map((project) => {
                  const meta = statusMeta[project.status]
                  const isSaved = savedIds.includes(project.id)
                  const isMenuOpen = openMenuId === project.id

                  return (
                    <tr
                      key={project.id}
                      className="group hover:bg-white/65 transition-colors"
                    >
                      <td className="py-4 pl-5 sm:pl-7 pr-3">
                        <button
                          type="button"
                          onClick={() => setSelectedBrief(project)}
                          className="text-left group/btn cursor-pointer"
                        >
                          <p className="font-medium text-[#3A0F34] group-hover/btn:underline decoration-[#EAAA00] underline-offset-4">
                            {project.title}
                          </p>
                          <p className="text-xs text-[#777780] mt-0.5">
                            {project.id} · Clarity {project.score}/100
                          </p>
                        </button>
                      </td>
                      <td className="py-4 px-3 text-[#211A20] font-medium whitespace-nowrap">
                        {project.team}
                      </td>
                      <td className="py-4 px-3 text-xs text-[#777780] whitespace-nowrap hidden sm:table-cell">
                        {project.submittedAt}
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap">
                        <Badge variant={meta.variant} dot>
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="py-4 pl-3 pr-5 sm:pr-7 text-right relative">
                        <button
                          type="button"
                          aria-label={`Actions for ${project.title}`}
                          aria-haspopup="menu"
                          aria-expanded={isMenuOpen}
                          onClick={(e) => {
                            e.stopPropagation()
                            setOpenMenuId(isMenuOpen ? null : project.id)
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3A0F34]/12 bg-white/80 text-[#3A0F34] hover:bg-white transition-colors cursor-pointer"
                        >
                          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <AnimatePresence>
                          {isMenuOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: 6, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 4, scale: 0.96 }}
                              transition={{ duration: 0.16, ease: MOTION.easeOut }}
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-5 sm:right-7 mt-1.5 w-52 rounded-2xl bg-white/95 backdrop-blur-2xl border border-white p-1.5 shadow-[0_18px_44px_-12px_rgba(58,15,52,0.28),0_0_0_1px_rgba(58,15,52,0.08)] z-40 text-left"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  navigate(`/analysis/${project.id}`)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#211A20] hover:bg-[#3A0F34]/[0.06] cursor-pointer"
                              >
                                <Sparkles className="h-3.5 w-3.5 text-[#EAAA00]" />
                                Open Analysis Results
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  navigate(`/editor/${project.id}`)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#211A20] hover:bg-[#3A0F34]/[0.06] cursor-pointer"
                              >
                                <FileEdit className="h-3.5 w-3.5 text-[#3A0F34]" />
                                Open in Brief Editor
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBrief(project)
                                  setOpenMenuId(null)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#211A20] hover:bg-[#3A0F34]/[0.06] cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#3A0F34]" />
                                View Structured Brief
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  updateStatus(
                                    project.id,
                                    project.status === 'approved'
                                      ? 'needs-review'
                                      : 'approved',
                                  )
                                  setOpenMenuId(null)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#211A20] hover:bg-[#3A0F34]/[0.06] cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#EAAA00]" />
                                {project.status === 'approved'
                                  ? 'Mark Needs Clarification'
                                  : 'Mark Brief Ready'}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  toggleSaved(project.id)
                                  setOpenMenuId(null)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#211A20] hover:bg-[#3A0F34]/[0.06] cursor-pointer"
                              >
                                <Bookmark className="h-3.5 w-3.5 text-[#704466]" />
                                {isSaved ? 'Remove from Saved' : 'Save Brief'}
                              </button>

                              <div className="my-1 border-t border-[#3A0F34]/[0.08]" />

                              <button
                                type="button"
                                onClick={() => {
                                  deleteProject(project.id)
                                  setOpenMenuId(null)
                                }}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete Project
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Brief Detail Modal */}
      <Modal
        open={Boolean(selectedBrief)}
        onClose={() => setSelectedBrief(null)}
        title={selectedBrief?.title ?? 'Project Brief'}
        description={
          selectedBrief
            ? `${selectedBrief.team} · ${selectedBrief.track} · ${selectedBrief.submittedAt}`
            : undefined
        }
        size="lg"
        footer={
          selectedBrief && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSaved(selectedBrief.id)}
              >
                {savedIds.includes(selectedBrief.id) ? 'Saved' : 'Save Brief'}
              </Button>
              <Button variant="primary" size="sm" onClick={() => setSelectedBrief(null)}>
                Done
              </Button>
            </>
          )
        }
      >
        {selectedBrief && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/80 border border-white p-4 shadow-sm">
              <div>
                <p className="text-xs font-medium text-[#777780]">Clarity Score</p>
                <p className="font-editorial text-4xl leading-none text-[#3A0F34]">
                  {selectedBrief.score}
                  <span className="font-sans text-sm font-normal text-[#777780] ml-1">
                    /100
                  </span>
                </p>
              </div>
              <Badge variant={statusMeta[selectedBrief.status].variant} dot>
                {statusMeta[selectedBrief.status].label}
              </Badge>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#704466] mb-2">
                Structured Summary
              </h2>
              <p className="text-sm text-[#211A20] leading-relaxed">
                {selectedBrief.summary}
              </p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#704466] mb-2">
                AI Clarifications &amp; Evidence
              </h2>
              <ul className="space-y-2">
                {selectedBrief.aiNotes.map((note) => (
                  <li
                    key={note}
                    className="flex items-start gap-2.5 text-sm text-[#211A20] rounded-xl bg-white/80 border border-[#3A0F34]/[0.08] px-3.5 py-2.5"
                  >
                    <Sparkles
                      className="h-4 w-4 text-[#EAAA00] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
