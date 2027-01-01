import type { HTMLAttributes } from 'react'

export type BadgeVariant =
  | 'default'
  | 'aubergine'
  | 'pale'
  | 'marigold'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  dot?: boolean
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[#DDE3E8]/70 text-[#211A20] border-white/80',
  aubergine: 'bg-[#3A0F34] text-white border-[#3A0F34]',
  pale: 'bg-[#704466]/12 text-[#3A0F34] border-[#704466]/20',
  marigold: 'bg-[#EAAA00]/20 text-[#5C3F00] border-[#EAAA00]/45',
  success: 'bg-emerald-700/10 text-emerald-900 border-emerald-700/20',
  warning: 'bg-[#EAAA00]/22 text-[#6B4A00] border-[#EAAA00]/45',
  danger: 'bg-rose-700/10 text-rose-900 border-rose-700/20',
  info: 'bg-[#DDE3E8]/85 text-[#3A0F34] border-[#3A0F34]/12',
}

const dotClasses: Record<BadgeVariant, string> = {
  default: 'bg-[#777780]',
  aubergine: 'bg-[#EAAA00]',
  pale: 'bg-[#704466]',
  marigold: 'bg-[#B88400]',
  success: 'bg-emerald-600',
  warning: 'bg-[#C48E00]',
  danger: 'bg-rose-600',
  info: 'bg-[#704466]',
}

export function Badge({
  variant = 'default',
  dot = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border whitespace-nowrap backdrop-blur-sm',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotClasses[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
