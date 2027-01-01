import type { HTMLAttributes } from 'react'

export type CardVariant = 'glass' | 'strong' | 'tinted' | 'aubergine'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  hoverable?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const variantClasses: Record<CardVariant, string> = {
  glass: 'glass-panel',
  strong: 'glass-panel-strong',
  tinted: 'glass-panel-tinted',
  aubergine: 'glass-aubergine',
}

const paddingClasses = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8 lg:p-9',
}

export function Card({
  variant = 'glass',
  hoverable = false,
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'rounded-[22px] relative overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        variantClasses[variant],
        hoverable
          ? 'hover:-translate-y-1 hover:shadow-[0_24px_54px_-18px_rgba(58,15,52,0.18),0_6px_18px_-6px_rgba(33,26,32,0.06),inset_0_1px_0_rgba(255,255,255,0.92)]'
          : '',
        paddingClasses[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`} {...props}>
      {children}
    </div>
  )
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  editorial?: boolean
}

export function CardTitle({
  editorial = false,
  className = '',
  children,
  ...props
}: CardTitleProps) {
  return (
    <h3
      className={[
        editorial
          ? 'font-editorial text-2xl sm:text-[26px] leading-[1.15] tracking-[-0.01em] font-normal'
          : 'text-base sm:text-[17px] font-semibold tracking-[-0.015em]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </h3>
  )
}

export function CardDescription({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={`text-sm text-[#777780] leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  )
}

export function CardContent({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`mt-4 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`mt-5 pt-4 border-t border-[#3A0F34]/[0.08] flex items-center justify-between gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
