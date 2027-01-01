import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PageSkeleton, PageTransition } from '../ui'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

const SIDEBAR_ID = 'briefready-sidebar'

export function AppLayout() {
  const location = useLocation()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="min-h-dvh flex relative bg-[#DDE3E8] text-[#211A20]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] rounded-full bg-[#3A0F34] px-4 py-2 text-xs font-semibold text-white shadow-lg"
      >
        Skip to main content
      </a>
      {/* Ice Silver Dashboard Canvas with Floating Decorative Elements */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-br from-[#DDE3E8] via-[#E8ECF0] to-[#F7F4EF]"
      >
        <motion.div
          animate={{ y: [0, -14, 0], x: [0, 8, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 right-[-6%] h-[420px] w-[420px] rounded-full bg-[#3A0F34]/[0.09] blur-3xl"
        />
        <motion.div
          animate={{ y: [0, 16, 0], x: [0, -10, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-[-12%] left-[18%] h-[360px] w-[360px] rounded-full bg-[#EAAA00]/[0.14] blur-3xl"
        />
        {/* Subtle floating glass rings */}
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden xl:block absolute top-28 right-14 h-28 w-28 rounded-full border border-white/60 bg-white/20 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]"
        />
        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden xl:block absolute bottom-20 right-1/4 h-16 w-16 rounded-2xl rotate-12 border border-white/60 bg-[#EAAA00]/10 backdrop-blur-md"
        />
      </div>

      <Sidebar
        id={SIDEBAR_ID}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="relative z-10 flex-1 flex flex-col min-w-0 lg:pl-[var(--sidebar-width)] print:pl-0">
        <Navbar
          sidebarId={SIDEBAR_ID}
          isSidebarOpen={isSidebarOpen}
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-7 sm:py-9 focus:outline-none"
        >
          <Suspense fallback={<PageSkeleton />}>
            <AnimatePresence mode="wait">
              <PageTransition key={location.pathname}>
                <Outlet />
              </PageTransition>
            </AnimatePresence>
          </Suspense>
        </main>

        <footer className="print:hidden px-4 sm:px-6 lg:px-10 py-5 border-t border-[#3A0F34]/[0.08] text-xs text-[#704466] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="font-semibold text-[#3A0F34]">BriefReady</strong> — From
            vague requests to clear projects.
          </span>
          <span>Ice Silver &amp; Aubergine Workspace · EnCode 2027</span>
        </footer>
      </div>
    </div>
  )
}
