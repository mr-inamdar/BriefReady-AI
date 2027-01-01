import { CheckCircle2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { NewAnalysisPanel } from '../components/dashboard/NewAnalysisPanel'
import { Badge, Card, Reveal } from '../components/ui'
import type { ProjectBrief } from '../data/mockData'

export function NewAnalysisPage() {
  const [latestBrief, setLatestBrief] = useState<ProjectBrief | null>(null)

  return (
    <div className="space-y-6">
      <Reveal>
        <NewAnalysisPanel onAnalysisComplete={(brief) => setLatestBrief(brief)} />
      </Reveal>

      {latestBrief && (
        <Reveal>
          <Card variant="aubergine" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge
                  variant="marigold"
                  dot
                  className="bg-[#EAAA00]/20 text-[#FDE68A] border-[#EAAA00]/35"
                >
                  Generated Brief Preview
                </Badge>
                <h2 className="mt-2 font-editorial text-3xl text-white">
                  {latestBrief.title}
                </h2>
                <p className="text-xs text-white/70">
                  Client: {latestBrief.team} · Clarity Score: {latestBrief.score}/100
                </p>
              </div>
              <span className="font-editorial text-5xl text-[#F3C84B]">
                {latestBrief.score}
              </span>
            </div>

            <p className="text-sm text-white/85 leading-relaxed">
              {latestBrief.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {latestBrief.aiNotes.map((note) => (
                <div
                  key={note}
                  className="rounded-xl bg-white/10 border border-white/15 p-3 text-xs text-white/90 flex items-start gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#F3C84B] shrink-0 mt-0.5" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
      )}

      {!latestBrief && (
        <Reveal delay={0.08}>
          <Card variant="glass" padding="md">
            <div className="flex items-center gap-3 text-xs text-[#704466]">
              <Sparkles className="h-4 w-4 text-[#EAAA00] shrink-0" />
              <span>
                Tip: Every project you analyse is automatically added to{' '}
                <strong className="text-[#3A0F34]">Recent Projects</strong> and{' '}
                <strong className="text-[#3A0F34]">Saved Briefs</strong>.
              </span>
            </div>
          </Card>
        </Reveal>
      )}
    </div>
  )
}
