export type BriefStatus = 'approved' | 'needs-review' | 'in-progress' | 'flagged'

export interface ProjectBrief {
  id: string
  title: string
  team: string
  track: string
  score: number
  status: BriefStatus
  submittedAt: string
  summary: string
  aiNotes: string[]
  criteria: {
    label: string
    score: number
    feedback: string
  }[]
}

export const MOCK_BRIEFS: ProjectBrief[] = [
  {
    id: 'BR-2027-01',
    title: 'GridPulse: Micro-Grid Load Balancer',
    team: 'VoltCraft',
    track: 'Climate & Energy',
    score: 94,
    status: 'approved',
    submittedAt: '2 hours ago',
    summary:
      'Edge-assisted forecasting engine that balances neighborhood solar battery storage in real time during peak load intervals.',
    aiNotes: [
      'Problem statement is sharply scoped with measurable kWh reduction targets.',
      'Architecture diagram clearly separates ingestion, inference, and control loops.',
      'Consider adding a brief fallback plan for intermittent rural connectivity.',
    ],
    criteria: [
      { label: 'Clarity & Scope', score: 96, feedback: 'Exceptionally concise objectives.' },
      { label: 'Technical Feasibility', score: 92, feedback: 'Realistic 36-hour MVP milestone.' },
      { label: 'Innovation Impact', score: 95, feedback: 'Strong differentiation over static schedulers.' },
      { label: 'Demo Readiness', score: 93, feedback: 'Clear live telemetry walkthrough outlined.' },
    ],
  },
  {
    id: 'BR-2027-02',
    title: 'MedBridge: Multilingual Discharge Companion',
    team: 'CareSync',
    track: 'HealthTech',
    score: 82,
    status: 'needs-review',
    submittedAt: '5 hours ago',
    summary:
      'Converts complex clinical discharge summaries into plain-language audio and visual checklists across six regional languages.',
    aiNotes: [
      'Strong user empathy and clear hospital workflow integration point.',
      'Privacy and PHI handling section needs explicit synthetic-data boundaries for the demo.',
      'Narrow the language scope to 2 languages for higher live demo reliability.',
    ],
    criteria: [
      { label: 'Clarity & Scope', score: 85, feedback: 'Good focus, minor scope creep in v1.' },
      { label: 'Technical Feasibility', score: 78, feedback: 'Six languages may strain validation time.' },
      { label: 'Innovation Impact', score: 88, feedback: 'High social impact potential.' },
      { label: 'Demo Readiness', score: 77, feedback: 'Define sample patient scenario upfront.' },
    ],
  },
  {
    id: 'BR-2027-03',
    title: 'TraceKit: Supply Chain Carbon Ledger',
    team: 'NodeZero',
    track: 'FinTech & Enterprise',
    score: 76,
    status: 'in-progress',
    submittedAt: '1 day ago',
    summary:
      'Automated invoice parser that estimates Scope 3 emissions for SMB suppliers and produces audit-ready quarterly summaries.',
    aiNotes: [
      'Target persona is well-defined (mid-market procurement leads).',
      'Missing citation for emission factor dataset sources.',
      'Explain how OCR edge cases will be validated before scoring.',
    ],
    criteria: [
      { label: 'Clarity & Scope', score: 80, feedback: 'Solid business framing.' },
      { label: 'Technical Feasibility', score: 74, feedback: 'PDF parsing pipeline needs fallback.' },
      { label: 'Innovation Impact', score: 79, feedback: 'Useful wedge into SMB compliance.' },
      { label: 'Demo Readiness', score: 71, feedback: 'Attach mock invoice set to brief.' },
    ],
  },
  {
    id: 'BR-2027-04',
    title: 'OmniStudy: Adaptive Lab Tutor',
    team: 'SyntaxSpark',
    track: 'EdTech & AI',
    score: 61,
    status: 'flagged',
    submittedAt: '2 days ago',
    summary:
      'Interactive study assistant that generates practice circuits and hints dynamically from uploaded course syllabi.',
    aiNotes: [
      'Problem statement is too broad; specify one course domain for EnCode 2027.',
      'No concrete evaluation metric or rubric defined for hint quality.',
      'Technical stack lists conflicting state libraries—streamline before kickoff.',
    ],
    criteria: [
      { label: 'Clarity & Scope', score: 58, feedback: 'Needs sharper MVP boundaries.' },
      { label: 'Technical Feasibility', score: 63, feedback: 'Circuit generation risk is unmitigated.' },
      { label: 'Innovation Impact', score: 68, feedback: 'Promising concept, crowded space.' },
      { label: 'Demo Readiness', score: 55, feedback: 'Missing step-by-step demo flow.' },
    ],
  },
]

export const RUBRIC_ITEMS = [
  {
    title: 'Problem Statement & Audience',
    weight: '25%',
    description:
      'Clearly identifies the user pain point, target persona, and why current alternatives fall short.',
    tips: ['Quantify the pain point', 'Avoid buzzword-only summaries', 'Name a specific primary user'],
  },
  {
    title: 'Technical Architecture & Feasibility',
    weight: '30%',
    description:
      'Outlines a realistic 36-hour hackathon architecture with clear API boundaries and data flow.',
    tips: ['Separate MVP vs stretch goals', 'Document key dependencies', 'Include a fallback plan'],
  },
  {
    title: 'Innovation & Differentiation',
    weight: '25%',
    description:
      'Demonstrates original thinking or a compelling combination of technologies suited to the track.',
    tips: ['Highlight your unique wedge', 'Explain why AI/tooling is essential', 'Keep claims grounded'],
  },
  {
    title: 'Demo & Storytelling Plan',
    weight: '20%',
    description:
      'Defines a repeatable 3-minute live demo flow with realistic sample data and clear success metrics.',
    tips: ['Script the happy path', 'Prepare synthetic sample inputs', 'State measurable outcomes'],
  },
]
