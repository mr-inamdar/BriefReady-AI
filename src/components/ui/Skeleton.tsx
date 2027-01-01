import type { HTMLAttributes } from 'react'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'full'
}

const roundedClasses = {
  sm: 'rounded-lg',
  md: 'rounded-2xl',
  lg: 'rounded-[22px]',
  full: 'rounded-full',
}

export function Skeleton({
  rounded = 'md',
  className = '',
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        'br-skeleton bg-[#DDE3E8]/75 border border-white/60',
        roundedClasses[rounded],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    />
  )
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading view">
      <div className="space-y-3">
        <Skeleton rounded="full" className="h-6 w-36" />
        <Skeleton rounded="md" className="h-11 w-2/3 max-w-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} rounded="lg" className="h-32 w-full" />
        ))}
      </div>
      <Skeleton rounded="lg" className="h-64 w-full" />
    </div>
  )
}
