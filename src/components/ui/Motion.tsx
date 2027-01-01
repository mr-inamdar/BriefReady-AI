import { animate, motion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MOTION, STAGGER } from '../../styles/tokens'

/**
 * Animated ambient canvas rendered behind the entire app.
 * Uses pure Ice Silver, Warm Ivory, Deep Aubergine & Marigold glow pools.
 */
export function AmbientBackground() {
  return (
    <div className="ambient-canvas" aria-hidden="true">
      <div className="ambient-orb ambient-orb-aubergine" />
      <div className="ambient-orb ambient-orb-marigold" />
      <div className="ambient-orb ambient-orb-silver" />
    </div>
  )
}

/**
 * Smooth page transition wrapper used for every route.
 */
export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={MOTION.pageTransition}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Scroll-triggered reveal for editorial sections.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.52, delay, ease: MOTION.easeOut }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Staggered container & item pair for card grids and metric rows.
 */
export function StaggerGrid({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div
      variants={STAGGER.container}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <motion.div variants={STAGGER.item} className={className}>
      {children}
    </motion.div>
  )
}

/**
 * Subtle scroll-linked parallax wrapper for floating editorial accents.
 */
export function ParallaxFloat({
  children,
  offset = 28,
  className = '',
}: {
  children: ReactNode
  offset?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset])

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  )
}

/**
 * Smoothly animates a numeric statistic from 0 (or previous value) to target.
 */
export function AnimatedCounter({
  value,
  duration = 0.9,
}: {
  value: number
  duration?: number
}) {
  const [displayValue, setDisplayValue] = useState(0)
  const prevRef = useRef(0)

  useEffect(() => {
    const from = prevRef.current
    const controls = animate(from, value, {
      duration,
      ease: MOTION.easeOut,
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    })
    prevRef.current = value
    return () => controls.stop()
  }, [value, duration])

  return <>{displayValue}</>
}
