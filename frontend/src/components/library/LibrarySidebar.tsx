import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { MIN_QUERY_LENGTH, useCategories } from '../../hooks/useLibrary'
import { useLists } from '../../hooks/useLists'
import { withReturnUrl } from '../../lib/returnUrl'
import { spineColorAt } from '../../lib/spine'
import BrandMark, { MoonIcon } from '../BrandMark'

const ITEM = 'flex items-center gap-3 rounded-lg px-3 py-2.25 text-[15px] hover:bg-surface/8 hover:text-surface'
const ACTIVE = 'bg-primary/22 text-surface shadow-[inset_3px_0_0_var(--color-primary)]'

function itemClass({ isActive }: { isActive: boolean }) {
  return `${ITEM} ${isActive ? ACTIVE : 'text-on-night'}`
}

function LibrarySidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-70 flex-none flex-col gap-5 self-start overflow-y-auto overscroll-contain bg-night px-4.5 pt-6 pb-8 text-on-night [scrollbar-color:var(--color-ocean)_transparent] scrollbar-thin lg:flex">
      <BrandMark className="px-3 text-surface" textClassName="text-[30px] tracking-[.5px]" />
      <QuickSearch />

      <Section label="DISCOVER">
        <NavLink to="/library" end className={itemClass}>
          <Icon d="M4 19V6a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2" />
          Library
        </NavLink>
        <Link to="/library#new-releases" className={`${ITEM} text-on-night`}>
          <Icon d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
          New Releases
        </Link>
        <Link to="/library#top-10" className={`${ITEM} text-on-night`}>
          <Icon d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
          Top 10
        </Link>
      </Section>

      <Genres />
      <MyShelves />
    </aside>
  )
}

function QuickSearch() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    if (trimmed.length < MIN_QUERY_LENGTH) return
    navigate(`/library/search?q=${encodeURIComponent(trimmed)}`)
    setQuery('')
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex items-center gap-2.5 rounded-full border border-surface/15 bg-surface/8 px-3.5 py-2.5 focus-within:border-shelf"
    >
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none text-on-night-soft">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <label htmlFor="quick-search" className="sr-only">
        Quick search
      </label>
      <input
        id="quick-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Quick search"
        className="min-w-0 flex-1 bg-transparent text-[15px] text-surface placeholder:text-on-night-soft focus-visible:outline-none"
      />
    </form>
  )
}

function Genres() {
  const { data: categories, isPending, error } = useCategories()
  if (error) return null

  return (
    <Section label="GENRES" gap="gap-0">
      {isPending
        ? Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="mx-3 my-2.5 h-3 w-2/3 animate-pulse rounded-sm bg-surface/10 motion-reduce:animate-none" />
          ))
        : categories.map((name, index) => (
            <NavLink
              key={name}
              to={`/library/category/${encodeURIComponent(name)}`}
              className={(state) => `${itemClass(state)} py-1.5`}
            >
              <span aria-hidden="true" className={`size-2 rounded-xs ring-1 ring-surface/35 ${spineColorAt(index)}`} />
              {name}
            </NavLink>
          ))}
    </Section>
  )
}

function MyShelves() {
  const { user } = useAuth()
  const location = useLocation()
  const lists = useLists(Boolean(user))

  const ordered = [...(lists.data ?? [])].sort((a, b) => Number(b.isDefault) - Number(a.isDefault))

  return (
    <Section label="MY SHELVES">
      <NavLink to="/my-library" className={(state) => `${itemClass(state)} ${state.isActive ? '' : 'bg-primary/14 text-surface'}`}>
        <MoonIcon size={18} />
        My Library
        <span className="ml-auto text-[11px] font-bold tracking-[1px] text-gold-light">NEW</span>
      </NavLink>

      {!user ? (
        <Link
          to={withReturnUrl('/login', location.pathname + location.search)}
          className={`${ITEM} text-on-night-soft`}
        >
          Log in to see your shelves
        </Link>
      ) : lists.isPending ? (
        <div className="mx-3 my-2.5 h-3 w-1/2 animate-pulse rounded-sm bg-surface/10 motion-reduce:animate-none" />
      ) : lists.error ? (
        <p className="px-3 py-2 text-sm text-on-night-soft">Could not load your shelves.</p>
      ) : (
        ordered.map((list) => (
          <NavLink key={list.id} to={`/my-books/${list.id}`} className={itemClass}>
            {list.isDefault && list.name === 'Read' ? (
              <Icon d="M5 12l5 5L20 7" />
            ) : (
              <Icon d="M6 3h12v18l-6-4-6 4z" />
            )}
            <span className="truncate">{list.name}</span>
            <span className="ml-auto text-[13px] text-on-night-muted">{list.bookCount}</span>
          </NavLink>
        ))
      )}
    </Section>
  )
}

function Section({ label, gap = 'gap-0.5', children }: { label: string; gap?: string; children: ReactNode }) {
  return (
    <nav aria-label={label.charAt(0) + label.slice(1).toLowerCase()} className={`flex flex-col ${gap}`}>
      <p className="px-3 pb-2 text-xs font-bold tracking-[1.6px] text-shelf">{label}</p>
      {children}
    </nav>
  )
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
      <path d={d} />
    </svg>
  )
}

export default LibrarySidebar
