import { motion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { MOTION } from '../../styles/tokens'

export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'

export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant
  size?: ButtonSize
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  isLoading?: boolean
  fullWidth?: boolean
  children?: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#491542] to-[#3A0F34] text-white border border-white/15 shadow-[0_10px_24px_-10px_rgba(58,15,52,0.52),inset_0_1px_0_rgba(255,255,255,0.2)] hover:from-[#561A4D] hover:to-[#3A0F34] hover:shadow-[0_14px_28px_-10px_rgba(58,15,52,0.62),inset_0_1px_0_rgba(255,255,255,0.26)]',
  accent:
    'bg-gradient-to-b from-[#F2BC29] to-[#EAAA00] text-[#211A20] border border-[#F7D15A]/70 shadow-[0_10px_24px_-10px_rgba(234,170,0,0.52),inset_0_1px_0_rgba(255,255,255,0.5)] hover:from-[#F6C63B] hover:to-[#E3A300]',
  secondary:
    'bg-white/75 text-[#211A20] border border-white/90 backdrop-blur-xl shadow-[0_6px_18px_-8px_rgba(58,15,52,0.12),0_0_0_1px_rgba(58,15,52,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-white/92 hover:shadow-[0_10px_24px_-10px_rgba(58,15,52,0.16),0_0_0_1px_rgba(58,15,52,0.14)]',
  outline:
    'bg-white/35 text-[#3A0F34] border border-[#3A0F34]/22 backdrop-blur-md hover:bg-[#3A0F34]/[0.07] hover:border-[#3A0F34]/42',
  ghost:
    'bg-transparent text-[#704466] border border-transparent hover:bg-[#3A0F34]/[0.06] hover:text-[#3A0F34]',
  danger:
    'bg-rose-600/10 text-rose-800 border border-rose-600/25 hover:bg-rose-600/18 hover:border-rose-600/40',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8.5 px-3.5 text-xs gap-1.5 rounded-full',
  md: 'h-10 px-5 text-sm gap-2 rounded-full',
  lg: 'h-11.5 px-6 text-sm gap-2 rounded-full',
}

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  isLoading = false,
  fullWidth = false,
  className = '',
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || isLoading)

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { y: -1 }}
      whileTap={isDisabled ? undefined : { scale: 0.975, y: 0 }}
      transition={MOTION.spring}
      className={[
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer select-none',
        'disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      )}
    </motion.button>
  )
}
