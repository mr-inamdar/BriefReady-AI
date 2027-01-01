export type BriefSectionKey =
  | 'overview'
  | 'objectives'
  | 'functionalRequirements'
  | 'nonFunctionalRequirements'
  | 'deliverables'
  | 'scope'
  | 'assumptions'
  | 'dependencies'
  | 'timeline'
  | 'risks'
  | 'acceptanceCriteria'
  | 'pendingDecisions'

export interface BriefListItem {
  id: string
  text: string
  priority?: 'high' | 'medium' | 'low'
}

export interface BriefDocument {
  id: string
  title: string
  clientName: string
  updatedAt: string
  overview: string
  objectives: BriefListItem[]
  functionalRequirements: BriefListItem[]
  nonFunctionalRequirements: BriefListItem[]
  deliverables: BriefListItem[]
  scope: string
  assumptions: BriefListItem[]
  dependencies: BriefListItem[]
  timeline: string
  risks: BriefListItem[]
  acceptanceCriteria: BriefListItem[]
  pendingDecisions: BriefListItem[]
}

export interface SectionDefinition {
  key: BriefSectionKey
  number: string
  title: string
  description: string
  kind: 'prose' | 'list'
  placeholder: string
}

export const BRIEF_SECTIONS: SectionDefinition[] = [
  {
    key: 'overview',
    number: '01',
    title: 'Project Overview',
    description: 'High-level context, problem statement, and strategic intent.',
    kind: 'prose',
    placeholder: 'Summarize the project background, core problem, and target users...',
  },
  {
    key: 'objectives',
    number: '02',
    title: 'Objectives',
    description: 'Measurable business and user outcomes this project must achieve.',
    kind: 'list',
    placeholder: 'Add an objective (e.g. Reduce onboarding time by 40%)...',
  },
  {
    key: 'functionalRequirements',
    number: '03',
    title: 'Functional Requirements',
    description: 'Concrete user flows, capabilities, and system behaviors.',
    kind: 'list',
    placeholder: 'Add a functional requirement...',
  },
  {
    key: 'nonFunctionalRequirements',
    number: '04',
    title: 'Non-functional Requirements',
    description: 'Performance, accessibility, security, and reliability targets.',
    kind: 'list',
    placeholder: 'Add a non-functional requirement (e.g. WCAG 2.1 AA compliance)...',
  },
  {
    key: 'deliverables',
    number: '05',
    title: 'Deliverables',
    description: 'Tangible artifacts, builds, or documentation handed over at completion.',
    kind: 'list',
    placeholder: 'Add a deliverable...',
  },
  {
    key: 'scope',
    number: '06',
    title: 'Project Scope',
    description: 'Explicit in-scope boundaries and out-of-scope exclusions.',
    kind: 'prose',
    placeholder: 'Define what is included in v1 and what is explicitly deferred...',
  },
  {
    key: 'assumptions',
    number: '07',
    title: 'Assumptions',
    description: 'Working premises agreed upon while drafting this brief.',
    kind: 'list',
    placeholder: 'Add an assumption...',
  },
  {
    key: 'dependencies',
    number: '08',
    title: 'Dependencies',
    description: 'External APIs, teams, approvals, or datasets required to proceed.',
    kind: 'list',
    placeholder: 'Add a dependency...',
  },
  {
    key: 'timeline',
    number: '09',
    title: 'Timeline',
    description: 'Key milestones, review checkpoints, and target launch window.',
    kind: 'prose',
    placeholder: 'Outline phases, sprint milestones, and target delivery dates...',
  },
  {
    key: 'risks',
    number: '10',
    title: 'Risks',
    description: 'Identified technical or delivery risks with mitigation notes.',
    kind: 'list',
    placeholder: 'Add a project risk...',
  },
  {
    key: 'acceptanceCriteria',
    number: '11',
    title: 'Acceptance Criteria',
    description: 'Verifiable conditions required for stakeholder sign-off.',
    kind: 'list',
    placeholder: 'Add an acceptance criterion...',
  },
  {
    key: 'pendingDecisions',
    number: '12',
    title: 'Pending Decisions',
    description: 'Open questions awaiting client or leadership resolution.',
    kind: 'list',
    placeholder: 'Add a pending decision...',
  },
]
