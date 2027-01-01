import { motion } from 'framer-motion'
import {
  BookmarkCheck,
  FileEdit,
  FolderKanban,
  LayoutDashboard,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { MOTION } from '../../styles/tokens'
import { Badge } from '../ui'

export interface SidebarProps {
  id: string
  isOpen: boolean
  onClose: () => void
}

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/new-analysis', label: 'New Analysis', icon: Sparkles, end: false },
  { to: '/editor', label: 'Brief Editor', icon: FileEdit, end: false },
  { to: '/projects', label: 'My Projects', icon: FolderKanban, end: false },
  { to: '/saved-briefs', label: 'Saved Briefs', icon: BookmarkCheck, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

export function Sidebar({ id, isOpen, onClose }: SidebarProps) {
  const location = useLocation()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <>
      {/* Mobile/tablet backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={[
          'fixed inset-0 z-40 bg-[#211A20]/35 backdrop-blur-sm transition-opacity duration-250 lg:hidden',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
      />

      {/* Deep Aubergine Frosted Sidebar */}
      <aside
        id={id}
        aria-label="Primary sidebar"
        className={[
          'print:hidden fixed top-0 left-0 z-50 flex h-dvh w-[var(--sidebar-width)] flex-col',
          'bg-gradient-to-b from-[#3A0F34]/[0.96] via-[#340D2F]/[0.96] to-[#260822]/[0.98]',
          'backdrop-blur-2xl border-r border-white/12 text-white',
          'shadow-[16px_0_48px_-20px_rgba(58,15,52,0.48),inset_-1px_0_0_rgba(255,255,255,0.08)]',
          'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'lg:translate-x-0 lg:z-30',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Subtle Aubergine/Marigold top glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-12 h-48 w-48 rounded-full bg-[#EAAA00]/16 blur-3xl"
        />

        {/* Brand Header */}
        <div className="relative flex h-[var(--navbar-height)] items-center justify-between px-5 border-b border-white/10">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-3 group"
          >
            <div className="relative flex h-9.5 w-9.5 items-center justify-center rounded-2xl bg-white/12 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] group-hover:bg-white/18 transition-colors">
              <span className="font-editorial text-xl leading-none text-white">B</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#EAAA00] ring-2 ring-[#3A0F34]"
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-[22px] tracking-[-0.01em] text-white">
                BriefReady
              </span>
              <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/60">
                Clarity Workspace
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 border border-white/15 text-white/80 hover:text-white hover:bg-white/20 transition-colors lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary" className="relative flex-1 overflow-y-auto px-3.5 py-6">
          <p className="px-3.5 mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
            Workspace
          </p>
          <ul className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to)

              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={[
                      'relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors duration-200',
                      isActive
                        ? 'text-[#211A20]'
                        : 'text-white/75 hover:text-white hover:bg-white/[0.08]',
                    ].join(' ')}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={MOTION.spring}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-[#F7F4EF] to-[#DDE3E8] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.95)]"
                      />
                    )}
                    <Icon
                      className={[
                        'relative z-10 h-4 w-4 shrink-0 transition-colors',
                        isActive ? 'text-[#3A0F34]' : 'text-[#EAAA00]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <span className="relative z-10 truncate">{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Bottom Brand Card */}
        <div className="relative p-4 border-t border-white/10 space-y-3">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center justify-center rounded-full bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-medium text-white/90 hover:bg-white/18 transition-colors"
          >
            ← Back to Landing Page
          </NavLink>
          <div className="rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/14 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">BriefReady AI</span>
              <Badge
                variant="marigold"
                dot
                className="bg-[#EAAA00]/20 text-[#FDE68A] border-[#EAAA00]/35"
              >
                Live UI
              </Badge>
            </div>
            <p className="mt-2 font-editorial text-base leading-snug text-white">
              From vague requests to clear projects.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
