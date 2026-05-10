export function SkeletonLine({ className = '' }) {
  return <div className={`bg-white/[0.05] rounded animate-pulse ${className}`} />
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`bg-bg-card border border-border-dim rounded-lg p-4 ${className}`}>
      <SkeletonLine className="h-3 w-24 mb-3" />
      <SkeletonLine className="h-4 w-3/4 mb-2" />
      <SkeletonLine className="h-3 w-full mb-1" />
      <SkeletonLine className="h-3 w-2/3" />
    </div>
  )
}
