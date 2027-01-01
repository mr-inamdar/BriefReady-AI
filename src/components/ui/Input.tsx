import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  leftIcon?: ReactNode
  rightElement?: ReactNode
}

export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightElement,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const descriptionId = error || hint ? `${inputId}-desc` : undefined

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium tracking-wide text-[#3A0F34]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="absolute left-3.5 z-10 inline-flex items-center text-[#704466] pointer-events-none"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={descriptionId}
          className={[
            'w-full h-10 rounded-xl bg-white/75 text-sm text-[#211A20] placeholder:text-[#777780]/80',
            'border backdrop-blur-md transition-all duration-200 shadow-[inset_0_1px_2px_rgba(33,26,32,0.03)]',
            error
              ? 'border-rose-500/60 focus:border-rose-600 focus:shadow-[0_0_0_3px_rgba(225,29,72,0.14)]'
              : 'border-[#3A0F34]/12 hover:border-[#3A0F34]/24 focus:bg-white focus:border-[#3A0F34]/45 focus:shadow-[0_0_0_3px_rgba(58,15,52,0.1)]',
            'focus:outline-none',
            leftIcon ? 'pl-10' : 'pl-3.5',
            rightElement ? 'pr-10' : 'pr-3.5',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-2.5 z-10 inline-flex items-center">
            {rightElement}
          </span>
        )}
      </div>
      {error ? (
        <p id={descriptionId} className="text-xs text-rose-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={descriptionId} className="text-xs text-[#777780]">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string
}

export function Textarea({
  label,
  hint,
  error,
  id,
  className = '',
  rows = 4,
  ...props
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const descriptionId = error || hint ? `${textareaId}-desc` : undefined

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs font-medium tracking-wide text-[#3A0F34]"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={descriptionId}
        className={[
          'w-full rounded-xl bg-white/75 px-3.5 py-3 text-sm text-[#211A20] placeholder:text-[#777780]/80',
          'border backdrop-blur-md transition-all duration-200 resize-y shadow-[inset_0_1px_2px_rgba(33,26,32,0.03)]',
          error
            ? 'border-rose-500/60 focus:border-rose-600 focus:shadow-[0_0_0_3px_rgba(225,29,72,0.14)]'
            : 'border-[#3A0F34]/12 hover:border-[#3A0F34]/24 focus:bg-white focus:border-[#3A0F34]/45 focus:shadow-[0_0_0_3px_rgba(58,15,52,0.1)]',
          'focus:outline-none',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error ? (
        <p id={descriptionId} className="text-xs text-rose-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={descriptionId} className="text-xs text-[#777780]">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
