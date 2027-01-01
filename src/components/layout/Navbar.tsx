import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCircle2, Menu, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useProjects } from '../../context/useProjects'
import { MOTION } from '../../styles/tokens'
import { Button, Input } from '../ui'

export interface NavbarProps {
  sidebarId: string
  isSidebarOpen: boolean
  onMenuClick: () => void
}

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Overview',
    subtitle: 'From vague requests to clear projects.',
  },
  '/new-analysis': {
    title: 'New Analysis',
    subtitle: 'Transform a raw client request into a structured brief',
  },
  '/analysis': {
    title: 'Analysis Results',
    subtitle: 'Evidence-linked requirements, ambiguities & risk breakdown',
  },
  '/editor': {
    title: 'Brief Editor',
    subtitle: 'Apple Pages-inspired document workspace for finalising briefs',
  },
  '/projects': {
    title: 'My Projects',
    subtitle: 'Manage and inspect every analysed project',
  },
  '/saved-briefs': {
    title: 'Saved Briefs',
    subtitle: 'Bookmarked briefs ready for stakeholder sign-off',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Workspace preferences & reviewer identity',
  },
}

export function Navbar({ sidebarId, isSidebarOpen, onMenuClick }: NavbarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { searchQuery, setSearchQuery } = useProjects()
  const [notifOpen, setNotifOpen] = useState(false)

  const current =
    routeTitles[location.pathname] ??
    (location.pathname.startsWith('/analysis')
      ? routeTitles['/analysis']
      : location.pathname.startsWith('/editor')
        ? routeTitles['/editor']
        : routeTitles['/dashboard'])

  return (
    <header className="print:hidden sticky top-0 z-20 flex h-[var(--navbar-height)] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 bg-[#DDE3E8]/70 backdrop-blur-2xl border-b border-white/70 shadow-[inset_0_-1px_0_rgba(58,15,52,0.06)]">
      {/* Left: Mobile Menu + Editorial Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          aria-controls={sidebarId}
          aria-expanded={isSidebarOpen}
          className="inline-flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full border border-white bg-white/80 text-[#3A0F34] hover:bg-white transition-colors lg:hidden cursor-pointer shadow-sm"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="font-editorial truncate text-2xl sm:text-[28px] leading-none text-[#3A0F34]">
            {current.title}
          </h1>
          <p className="hidden sm:block truncate mt-0.5 text-xs text-[#704466]">
            {current.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Search, Bell, Marigold CTA, Avatar */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 relative">
        <div className="hidden md:block w-56 xl:w-72">
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects or clients..."
            aria-label="Search projects or clients"
            leftIcon={<Search className="h-4 w-4" />}
            className="h-9.5 rounded-full text-xs bg-white/80"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative inline-flex h-9.5 w-9.5 items-center justify-center rounded-full border border-white bg-white/80 text-[#3A0F34] hover:bg-white shadow-sm transition-colors cursor-pointer"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-[#EAAA00] ring-2 ring-white"
            />
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: MOTION.easeOut }}
                className="absolute right-0 mt-2.5 w-72 rounded-2xl bg-white/95 backdrop-blur-2xl border border-white p-4 shadow-[0_20px_50px_-14px_rgba(58,15,52,0.24),0_0_0_1px_rgba(58,15,52,0.08)] z-50"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-[#3A0F34]/10">
                  <span className="text-xs font-semibold text-[#3A0F34]">
                    Recent Activity
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-medium text-[#704466] hover:text-[#3A0F34] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
                <ul className="mt-3 space-y-2.5 text-xs">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#EAAA00] shrink-0 mt-0.5" />
                    <span className="text-[#211A20]">
                      <strong>GridPulse</strong> scored 94/100 clarity.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#704466] shrink-0 mt-0.5" />
                    <span className="text-[#777780]">
                      <strong>MedBridge</strong> has 1 pending clarification.
                    </span>
                  </li>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Button
          variant="accent"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => navigate('/new-analysis')}
          className="h-9.5 px-4 font-semibold"
        >
          <span className="hidden sm:inline">New Analysis</span>
          <span className="sm:hidden">Analyse</span>
        </Button>

        <button
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Open reviewer settings"
          className="hidden sm:flex h-9.5 w-9.5 items-center justify-center rounded-full bg-[#3A0F34] border border-white/60 text-xs font-semibold text-white shadow-sm hover:bg-[#491542] transition-colors cursor-pointer"
          title="Reviewer Settings"
        >
          EC
        </button>
      </div>
    </header>
  )
}
