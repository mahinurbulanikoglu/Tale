import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, LibraryBig, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'

type UserMenuProps = {
  userName: string
  overlay: boolean
}

function UserMenu({ userName, overlay }: UserMenuProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleSignOut() {
    setOpen(false)
    signOut()
    navigate('/library')
  }

  const itemClass =
    'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-foreground hover:bg-background'

  return (
    <div ref={containerRef} className="relative ml-auto">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={menuId}
        className={`flex items-center gap-2 rounded-full py-1 pr-2 pl-1 ${
          overlay ? 'text-surface hover:bg-surface/10' : 'text-foreground hover:bg-surface'
        }`}
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-ocean font-serif text-lg font-semibold text-surface"
        >
          {userName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-40 truncate font-semibold sm:inline">{userName}</span>
        <span className="sr-only sm:hidden">{userName}</span>
        <ChevronDown size={18} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-book"
        >
          <p className="truncate px-3 pt-2 pb-2.5 text-sm">
            Signed in as <span className="font-semibold text-foreground">{userName}</span>
          </p>
          <div className="mb-1.5 h-px bg-border" />
          <Link to="/my-books" onClick={() => setOpen(false)} className={itemClass}>
            <LibraryBig size={18} aria-hidden="true" />
            My Books
          </Link>
          <button type="button" onClick={handleSignOut} className={itemClass}>
            <LogOut size={18} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export default UserMenu
