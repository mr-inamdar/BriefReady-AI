import { MotionConfig } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { PageSkeleton } from './components/ui'
import { ProjectsProvider } from './context/ProjectsContext'

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })),
)
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })),
)
const NewAnalysisPage = lazy(() =>
  import('./pages/NewAnalysisPage').then((m) => ({ default: m.NewAnalysisPage })),
)
const AnalysisResultsPage = lazy(() =>
  import('./pages/AnalysisResultsPage').then((m) => ({
    default: m.AnalysisResultsPage,
  })),
)
const BriefEditorPage = lazy(() =>
  import('./pages/BriefEditorPage').then((m) => ({ default: m.BriefEditorPage })),
)
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
)
const SavedBriefsPage = lazy(() =>
  import('./pages/SavedBriefsPage').then((m) => ({ default: m.SavedBriefsPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ProjectsProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="min-h-dvh bg-[#DDE3E8] p-6 sm:p-10">
                <div className="mx-auto max-w-7xl">
                  <PageSkeleton />
                </div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<OverviewPage />} />
                <Route path="/new-analysis" element={<NewAnalysisPage />} />
                <Route path="/analysis" element={<AnalysisResultsPage />} />
                <Route path="/analysis/:id" element={<AnalysisResultsPage />} />
                <Route path="/editor" element={<BriefEditorPage />} />
                <Route path="/editor/:id" element={<BriefEditorPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/saved-briefs" element={<SavedBriefsPage />} />
                <Route path="/settings" element={<SettingsPage />} />

                {/* Legacy route aliases */}
                <Route path="/briefs" element={<Navigate to="/projects" replace />} />
                <Route
                  path="/review"
                  element={<Navigate to="/new-analysis" replace />}
                />
                <Route
                  path="/guidelines"
                  element={<Navigate to="/saved-briefs" replace />}
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ProjectsProvider>
    </MotionConfig>
  )
}

export default App
