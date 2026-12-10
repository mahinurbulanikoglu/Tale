import { useId, useRef } from 'react'
import { useCategories } from '../hooks/useLibrary'
import CategoryTile from './CategoryTile'
import ErrorMessage from './ErrorMessage'

const ROW = 'flex gap-3.5 overflow-x-auto snap-x snap-mandatory pt-1 pb-3 [scrollbar-width:thin]'
const SKELETON_COUNT = 8

/** "Browse by category" bölümü: yatay kaydırılan kategori kutucukları. */
function CategoryRow() {
  const { data: categories, isPending, error, refetch } = useCategories()
  const headingId = useId()
  // Okların kaydıracağı listeye erişmek için.
  const rowRef = useRef<HTMLUListElement>(null)

  function scrollRow(direction: 1 | -1) {
    const row = rowRef.current
    if (!row) return
    // Görünen genişliğin %80'i kadar kaydır: bir sonraki kutular görünür, biraz da öncekinden kalır.
    row.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' })
  }

  // Kategori yoksa bölümü hiç gösterme.
  if (categories && categories.length === 0) return null

  return (
    <section aria-labelledby={headingId} className="mt-12">
      <div className="mb-4 flex items-center justify-between">
        <h2 id={headingId} className="text-2xl font-semibold">
          Browse by category
        </h2>

        {/* Oklar yalnızca masaüstünde; mobilde parmakla kaydırılır. */}
        {categories && (
          <div className="hidden gap-2 md:flex">
            <ArrowButton label="Scroll categories left" direction={-1} onClick={() => scrollRow(-1)} />
            <ArrowButton label="Scroll categories right" direction={1} onClick={() => scrollRow(1)} />
          </div>
        )}
      </div>

      {isPending ? (
        <div className={ROW} aria-busy="true" aria-label="Loading categories">
          {Array.from({ length: SKELETON_COUNT }, (_, i) => (
            <div key={i} className="h-23 w-39 flex-none animate-pulse rounded-md bg-border motion-reduce:animate-none" />
          ))}
        </div>
      ) : error ? (
        <ErrorMessage error={error} onRetry={() => refetch()} />
      ) : (
        <ul ref={rowRef} className={ROW}>
          {categories.map((name, index) => (
            <li key={name} className="flex-none snap-start">
              <CategoryTile name={name} index={index} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type ArrowButtonProps = {
  label: string
  direction: 1 | -1
  onClick: () => void
}

function ArrowButton({ label, direction, onClick }: ArrowButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary-hover"
    >
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={direction === -1 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

export default CategoryRow
