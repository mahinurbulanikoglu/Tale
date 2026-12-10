import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

const MIN_QUERY_LENGTH = 2 // API kuralı: q en az 2 karakter

type SearchBarProps = {
  /** Kutuda başlangıçta yazan metin (ör. arama sonuçları sayfasında mevcut arama). */
  initialQuery?: string
}

/** Hap biçimli arama kutusu. Gönderilince /library/search?q=... sayfasına gider. */
function SearchBar({ initialQuery = '' }: SearchBarProps) {
  // Kontrollü input: kutudaki metin React state'inde tutulur, her tuşta güncellenir.
  const [query, setQuery] = useState(initialQuery)
  // useNavigate: kodla başka bir sayfaya geçmek için (link tıklamadan).
  const navigate = useNavigate()
  const inputId = useId()
  const hintId = useId()

  const trimmed = query.trim()
  const tooShort = trimmed.length < MIN_QUERY_LENGTH
  // Kullanıcı yazmaya başladı ama henüz yeterli değil: ipucu göster.
  const showHint = trimmed.length > 0 && tooShort

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Formun varsayılan davranışı sayfayı yeniden yüklemektir; bunu engelliyoruz.
    event.preventDefault()
    if (tooShort) return
    navigate(`/library/search?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="max-w-2xl">
      <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pr-1.5 pl-5 shadow-sm focus-within:border-primary">
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="flex-none"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>

        <label htmlFor={inputId} className="sr-only">
          Search books by title or author
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title or author…"
          aria-describedby={showHint ? hintId : undefined}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-lg text-foreground placeholder:text-muted focus-visible:outline-none"
        />

        <button
          type="submit"
          disabled={tooShort}
          className="h-11 flex-none rounded-full bg-primary px-6 text-lg font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary"
        >
          Search
        </button>
      </div>

      {showHint && (
        <p id={hintId} className="mt-2 ml-5 text-sm">
          Type at least {MIN_QUERY_LENGTH} characters.
        </p>
      )}
    </form>
  )
}

export default SearchBar
