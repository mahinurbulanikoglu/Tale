import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/useAuth'
import type { BookInfo } from '../api/types'
import BackLink from '../components/BackLink'
import BookCover from '../components/BookCover'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import { useBook } from '../hooks/useLibrary'
import { formatPublishedDate } from '../lib/format'

/** /books/:externalId : kitap detayı. */
function BookDetail() {
  const { externalId = '' } = useParams()
  const { data: book, isPending, error, refetch } = useBook(externalId)

  return (
    <div>
      <BackButton />

      <div className="mt-6">
        {isPending ? (
          <DetailSkeleton />
        ) : error instanceof ApiError && error.status === 404 ? (
          <div>
            <EmptyState
              message="We couldn't find this book."
              hint="It may no longer be available from our book source."
            />
            <Link to="/library" className="font-semibold text-primary-hover underline hover:text-foreground">
              Browse the Library
            </Link>
          </div>
        ) : error || !book ? (
          <ErrorMessage error={error} onRetry={() => refetch()} />
        ) : (
          <BookInfoView book={book} />
        )}
      </div>
    </div>
  )
}

function BookInfoView({ book }: { book: BookInfo }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const details = [
    book.category,
    book.pageCount ? `${book.pageCount} pages` : null,
    book.publishedDate ? formatPublishedDate(book.publishedDate) : null,
  ].filter((item): item is string => Boolean(item))

  function handleAddToList() {
    if (!user) {
      navigate(`/login?returnUrl=${encodeURIComponent(location.pathname)}`)
      return
    }
    // TODO (lists fazı): liste seçme penceresi
    navigate('/my-books')
  }

  return (
    <article className="flex flex-col gap-10 md:flex-row md:items-start">
      {/* React 19: bileşen içindeki <title> tarayıcı sekmesinin başlığını değiştirir. */}
      <title>{`${book.title} · Tale`}</title>

      <div className="w-52 flex-none sm:w-60 md:w-64">
        <BookCover title={book.title} authors={book.authors} coverUrl={book.coverUrl} />
      </div>

      <div className="min-w-0 flex-1">
        <h1 className="text-4xl leading-tight font-semibold md:text-5xl">{book.title}</h1>
        {book.authors && <p className="mt-3 text-xl">by {book.authors}</p>}

        {details.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Book details">
            {details.map((item) => (
              <li key={item} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm text-foreground">
                {item}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={handleAddToList}
          className="mt-8 inline-flex h-13 items-center gap-2 rounded-full bg-primary px-8 text-lg font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover"
        >
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add to list
        </button>

        <Description text={book.description} />
      </div>
    </article>
  )
}

// Bu uzunluğu aşan açıklamalar kısaltılır, "Read more" ile açılır.
const LONG_DESCRIPTION = 600

function Description({ text }: { text: string | null }) {
  const [expanded, setExpanded] = useState(false)

  if (!text) {
    return <p className="mt-10 italic">No description available for this book.</p>
  }

  const isLong = text.length > LONG_DESCRIPTION

  return (
    <section className="mt-10 max-w-prose">
      <h2 className="mb-3 text-2xl font-semibold">About this book</h2>
      <p className={`text-lg leading-relaxed whitespace-pre-line ${isLong && !expanded ? 'line-clamp-6' : ''}`}>
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="mt-3 font-semibold text-primary-hover underline hover:text-foreground"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </section>
  )
}

/** Sitenin içinden gelindiyse bir önceki sayfaya (ör. arama sonuçları) döner; doğrudan açıldıysa Library'ye. */
function BackButton() {
  const navigate = useNavigate()
  const location = useLocation()
  // Sayfa doğrudan adres çubuğundan açıldıysa React Router'ın geçmişinde önceki sayfa yoktur.
  const cameFromSite = location.key !== 'default'

  if (!cameFromSite) return <BackLink to="/library" label="Library" />

  return (
    <button
      type="button"
      onClick={() => navigate(-1)}
      className="inline-flex items-center gap-1.5 rounded-sm py-2 font-semibold text-primary-hover hover:text-foreground"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 6l-6 6 6 6" />
      </svg>
      Back
    </button>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-10 motion-reduce:animate-none md:flex-row" aria-busy="true" aria-label="Loading book">
      <div className="aspect-2/3 w-52 flex-none rounded-sm bg-border sm:w-60 md:w-64" />
      <div className="flex-1 space-y-4">
        <div className="h-10 w-3/4 rounded-sm bg-border" />
        <div className="h-6 w-1/3 rounded-sm bg-border" />
        <div className="flex gap-2 pt-2">
          <div className="h-8 w-24 rounded-full bg-border" />
          <div className="h-8 w-24 rounded-full bg-border" />
        </div>
        <div className="h-13 w-44 rounded-full bg-border" />
        <div className="space-y-2 pt-6">
          <div className="h-4 w-full rounded-sm bg-border" />
          <div className="h-4 w-full rounded-sm bg-border" />
          <div className="h-4 w-2/3 rounded-sm bg-border" />
        </div>
      </div>
    </div>
  )
}

export default BookDetail
