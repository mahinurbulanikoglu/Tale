import { Link } from 'react-router'
import type { BookInfo } from '../api/types'
import BookCover from './BookCover'

type BookCardProps = {
  book: BookInfo
  /**
   * true: kapağın altına raf çizgisi çizer (Popular / New Releases rafları).
   * Çizgi sağdaki boşluğa (gap-5 = 20px) taşar, yan yana kartlarda kesintisiz raf olur.
   */
  onShelf?: boolean
}

/** Kitap kartı: kapak, başlık (en fazla 2 satır), yazar. Tıklanınca kitap detayına gider. */
function BookCard({ book, onShelf = false }: BookCardProps) {
  return (
    <Link to={`/books/${encodeURIComponent(book.externalId)}`} className="group block rounded-sm">
      <BookCover
        title={book.title}
        authors={book.authors}
        coverUrl={book.coverUrl}
        decorative
        className="transition duration-150 group-hover:-translate-y-0.5 group-hover:shadow-book-hover motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
      />

      {onShelf && <div aria-hidden="true" className="-mr-5 h-2 bg-shelf shadow-sm" />}

      <p className="mt-3 line-clamp-2 text-sm leading-snug font-semibold text-foreground">{book.title}</p>
      {book.authors && <p className="mt-0.5 truncate text-sm">{book.authors}</p>}
    </Link>
  )
}

export default BookCard
