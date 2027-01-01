import { Check, ShieldCheck } from 'lucide-react'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StaggerGrid,
  StaggerItem,
} from '../components/ui'
import { RUBRIC_ITEMS } from '../data/mockData'

export function GuidelinesPage() {
  return (
    <div className="space-y-6">
      <Card variant="aubergine" padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <Badge
              variant="marigold"
              dot
              className="bg-[#EAAA00]/18 text-[#FDE68A] border-[#EAAA00]/35"
            >
              EnCode 2027 Official Rubric
            </Badge>
            <h2 className="font-editorial text-3xl sm:text-4xl leading-tight text-white">
              How project briefs are evaluated
            </h2>
            <p className="text-sm text-white/76 leading-relaxed">
              Every brief submitted to BriefReady is assessed across four weighted
              dimensions to turn early ideas into clear, buildable hackathon plans.
            </p>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/12 border border-white/20 text-[#F3C84B]">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
        </div>
      </Card>

      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RUBRIC_ITEMS.map((item, idx) => (
          <StaggerItem key={item.title}>
            <Card hoverable padding="lg" className="flex flex-col h-full">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium uppercase tracking-[0.1em] text-[#777780]">
                    Criterion 0{idx + 1}
                  </span>
                  <Badge variant="marigold">{item.weight} weight</Badge>
                </div>
                <CardTitle editorial className="mt-2 text-[#3A0F34]">
                  {item.title}
                </CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>

              <CardContent className="mt-5 pt-4 border-t border-[#3A0F34]/[0.08]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#704466] mb-3">
                  Checklist Tips
                </p>
                <ul className="space-y-2.5">
                  {item.tips.map((tip) => (
                    <li
                      key={tip}
                      className="flex items-center gap-2.5 text-sm text-[#211A20]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3A0F34]/10 text-[#3A0F34]">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  )
}
