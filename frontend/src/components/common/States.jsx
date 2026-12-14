import { AlertCircle, LoaderCircle, PackageSearch } from 'lucide-react'

export function LoadingState({ label = 'Loading' }) {
  return <div className="state-message" role="status"><LoaderCircle className="spin" size={22} />{label}…</div>
}

export function SkeletonBlock({ className = '' }) {
  return <span aria-hidden="true" className={`skeleton ${className}`} />
}

export function ProductGridSkeleton({ count = 4 }) {
  return <div className="product-grid skeleton-grid" role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, index) => <article className="product-card skeleton-product" key={index}>
      <SkeletonBlock className="skeleton-product-image" />
      <div className="skeleton-product-copy"><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /><SkeletonBlock className="skeleton-line tiny" /></div>
    </article>)}
  </div>
}

export function CategoryGridSkeleton({ count = 6 }) {
  return <div className="category-grid skeleton-category-grid" role="status" aria-label="Loading categories">
    {Array.from({ length: count }, (_, index) => <div className="category-tile skeleton-category" key={index}><SkeletonBlock className="skeleton-circle"/><SkeletonBlock className="skeleton-line short"/></div>)}
  </div>
}

export function ListSkeleton({ rows = 3 }) {
  return <div className="skeleton-list" role="status" aria-label="Loading items">
    {Array.from({ length: rows }, (_, index) => <div className="skeleton-list-row" key={index}><SkeletonBlock className="skeleton-thumb"/><span><SkeletonBlock className="skeleton-line"/><SkeletonBlock className="skeleton-line short"/></span></div>)}
  </div>
}

export function ErrorState({ message, onRetry }) {
  return <div className="state-box" role="alert"><AlertCircle size={22} /><p>{message || 'We could not load this right now.'}</p>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>
}

export function EmptyState({ title = 'Nothing here yet', message = 'Check back soon.', children }) {
  return <div className="state-box"><PackageSearch size={26} /><strong>{title}</strong><p>{message}</p>{children}</div>
}
