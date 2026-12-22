import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { MoonIcon } from './BrandMark'

const LINK = 'text-[15px] text-on-night-soft hover:text-surface'
const HEADING = 'text-xs font-bold tracking-[1.6px] text-shelf'
const YEAR = new Date().getFullYear()

function Footer() {
  const { user } = useAuth()

  return (
    <footer className="border-t-3 border-primary bg-night px-6 pt-14 pb-7 text-on-night-soft md:px-12">
      <div className="flex flex-wrap justify-between gap-12">
        <div className="max-w-90 flex-[1_1_280px]">
          <Link to="/" className="flex items-center gap-2.5">
            <MoonIcon size={24} />
            <span className="font-serif text-[28px] font-semibold text-surface">Tale</span>
          </Link>
          <p className="mt-3.5 font-serif text-lg leading-snug text-parchment italic">
            Every shelf holds a story waiting for you.
          </p>
        </div>

        <div className="flex flex-wrap gap-16">
          <nav aria-label="Explore" className="flex flex-col gap-2.5">
            <p className={HEADING}>EXPLORE</p>
            <Link to="/library" className={LINK}>
              Library
            </Link>
            <Link to="/library#new-releases" className={LINK}>
              New Releases
            </Link>
            <Link to="/library#top-10" className={LINK}>
              Top 10
            </Link>
          </nav>
          <nav aria-label="Your shelves" className="flex flex-col gap-2.5">
            <p className={HEADING}>YOUR SHELVES</p>
            <Link to="/my-books" className={LINK}>
              My Books
            </Link>
            <Link to="/my-library" className={LINK}>
              My Library
            </Link>
          </nav>
          {!user && (
            <nav aria-label="Account" className="flex flex-col gap-2.5">
              <p className={HEADING}>ACCOUNT</p>
              <Link to="/login" className={LINK}>
                Log in
              </Link>
              <Link to="/register" className={LINK}>
                Create account
              </Link>
            </nav>
          )}
        </div>
      </div>

      <div className="mt-11 flex flex-wrap justify-between gap-3 border-t border-surface/15 pt-5 text-sm text-on-night-muted">
        <span>© {YEAR} Tale</span>
        <span>Book data from Google Books</span>
      </div>
    </footer>
  )
}

export default Footer
