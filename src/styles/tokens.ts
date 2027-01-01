/**
 * BriefReady Design Tokens
 * Brand identity: Ice Silver, Deep Aubergine & Marigold
 * Aesthetic: Apple-inspired glassmorphism × editorial luxury SaaS
 */

export const COLORS = {
  // Primary Palette
  iceSilver: '#DDE3E8',
  deepAubergine: '#3A0F34',
  marigold: '#EAAA00',

  // Supporting Colors
  warmIvory: '#F7F4EF',
  softWhite: '#FFFFFF',
  mutedGrey: '#777780',
  paleAubergine: '#704466',
  darkText: '#211A20',
} as const

export const TYPOGRAPHY = {
  display: '"Instrument Serif", Georgia, "Times New Roman", serif',
  sans: '"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
} as const

export const MOTION = {
  // Smooth Apple-like deceleration curve
  easeOut: [0.22, 1, 0.36, 1] as const,
  // Subtle spring for interactive controls
  spring: {
    type: 'spring' as const,
    stiffness: 360,
    damping: 30,
    mass: 0.9,
  },
  gentleSpring: {
    type: 'spring' as const,
    stiffness: 220,
    damping: 26,
  },
  pageTransition: {
    duration: 0.42,
    ease: [0.22, 1, 0.36, 1] as const,
  },
} as const

export const STAGGER = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.065,
        delayChildren: 0.04,
      },
    },
  },
  item: {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  },
} as const
