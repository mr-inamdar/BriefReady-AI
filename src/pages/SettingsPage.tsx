import { Check, Save } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '../components/ui'

export function SettingsPage() {
  const [name, setName] = useState('Aarav Mehta')
  const [email, setEmail] = useState('reviewer@encode2027.dev')
  const [role, setRole] = useState('Lead Track Reviewer')
  const [saved, setSaved] = useState(false)
  const [preferences, setPreferences] = useState({
    autoHighlightGaps: true,
    showRubricWeights: true,
    emailDigests: false,
  })

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Card variant="strong" padding="lg">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle editorial className="text-[#3A0F34]">
              Reviewer Profile
            </CardTitle>
            <Badge variant="default">Local Preview</Badge>
          </div>
          <CardDescription>
            Customize how your reviewer identity appears inside BriefReady.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hint="No emails are sent in frontend preview mode."
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              {saved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved locally
                </span>
              )}
              <Button type="submit" size="sm" leftIcon={<Save className="h-4 w-4" />}>
                Save Preferences
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card padding="lg">
        <CardHeader>
          <CardTitle editorial className="text-[#3A0F34]">
            Interface Preferences
          </CardTitle>
          <CardDescription>
            Control visual highlights displayed across project brief reviews.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {[
            {
              key: 'autoHighlightGaps' as const,
              title: 'Highlight scope risks automatically',
              description:
                'Display warning badges on criteria scoring below 70%.',
            },
            {
              key: 'showRubricWeights' as const,
              title: 'Show EnCode 2027 rubric weights',
              description:
                'Surface percentage weights beside each evaluation card.',
            },
            {
              key: 'emailDigests' as const,
              title: 'Daily queue digest (upcoming)',
              description:
                'Receive a summary of newly submitted team briefs each morning.',
            },
          ].map((item) => {
            const enabled = preferences[item.key]
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-2xl bg-white/65 border border-[#3A0F34]/[0.08] p-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#211A20]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#777780]">{item.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    setPreferences((prev) => ({
                      ...prev,
                      [item.key]: !prev[item.key],
                    }))
                  }
                  className={[
                    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
                    enabled
                      ? 'bg-[#3A0F34] border-[#3A0F34]'
                      : 'bg-[#DDE3E8] border-[#3A0F34]/12',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200',
                      enabled ? 'translate-x-6' : 'translate-x-1',
                    ].join(' ')}
                  />
                </button>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
