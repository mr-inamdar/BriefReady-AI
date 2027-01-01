import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react'
import { useState } from 'react'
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
} from '../components/ui'
import { MOCK_BRIEFS } from '../data/mockData'

export function ReviewPage() {
  const defaultBrief = MOCK_BRIEFS[0]
  const [title, setTitle] = useState(defaultBrief.title)
  const [team, setTeam] = useState(defaultBrief.team)
  const [draft, setDraft] = useState(defaultBrief.summary)
  const [activePreset, setActivePreset] = useState(defaultBrief.id)

  const selectedPreset =
    MOCK_BRIEFS.find((b) => b.id === activePreset) ?? defaultBrief

  const handleLoadPreset = (id: string) => {
    const found = MOCK_BRIEFS.find((b) => b.id === id)
    if (!found) return
    setActivePreset(found.id)
    setTitle(found.title)
    setTeam(found.team)
    setDraft(found.summary)
  }

  return (
    <div className="space-y-6">
      {/* Preset selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#777780] mr-1">
            Sample Briefs:
          </span>
          {MOCK_BRIEFS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLoadPreset(item.id)}
              className={[
                'px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer',
                activePreset === item.id
                  ? 'bg-[#3A0F34] text-white border-[#3A0F34] shadow-[0_6px_16px_-8px_rgba(58,15,52,0.5)]'
                  : 'bg-white/70 text-[#704466] border-white hover:bg-white hover:text-[#3A0F34]',
              ].join(' ')}
            >
              {item.team}
            </button>
          ))}
        </div>

        <Badge variant="marigold" dot>
          UI Preview · No Backend
        </Badge>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Brief Input */}
        <Card variant="strong" padding="lg">
          <CardHeader>
            <CardTitle editorial className="text-[#3A0F34]">
              Brief Draft Editor
            </CardTitle>
            <CardDescription>
              Edit the proposal copy to preview the review studio layout. Live AI
              evaluation will connect in a future phase.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <Input
              label="Project Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input
              label="Team Name"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
            />
            <Textarea
              label="Proposal Summary"
              rows={8}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              hint={`${draft.trim().split(/\s+/).filter(Boolean).length} words`}
            />

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => handleLoadPreset(activePreset)}
              >
                Reset Sample
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Sparkles className="h-4 w-4 text-[#EAAA00]" />}
                disabled
                title="AI backend will be connected in a future phase"
              >
                Run Review (Soon)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right: Evaluation Output */}
        <Card variant="aubergine" padding="lg" className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3C84B]">
                Sample Evaluation Output
              </p>
              <h2 className="mt-1 font-editorial text-3xl text-white">
                Clarity Score
              </h2>
            </div>
            <div className="flex flex-col items-end">
              <span className="font-editorial text-5xl leading-none text-white">
                {selectedPreset.score}
              </span>
              <span className="mt-1 text-[11px] text-white/60">out of 100</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {selectedPreset.criteria.map((criterion) => (
              <div
                key={criterion.label}
                className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-white">{criterion.label}</span>
                  <span className="text-[#F3C84B]">{criterion.score}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#EAAA00] to-[#FDE68A]"
                    style={{ width: `${criterion.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-white/70">{criterion.feedback}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
              Key Actionable Notes
            </h3>
            {selectedPreset.aiNotes.map((note) => (
              <div
                key={note}
                className="flex items-start gap-2.5 rounded-xl bg-white/10 border border-white/15 p-3 text-sm text-white/90"
              >
                <CheckCircle2
                  className="h-4 w-4 text-[#F3C84B] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{note}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
