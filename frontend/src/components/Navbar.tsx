import { LogIn } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { withReturnUrl } from '../lib/returnUrl'
import UserMenu from './UserMenu'

type NavbarProps = {
  variant?: 'default' | 'overlay'
}

function Navbar({ variant = 'default' }: NavbarProps) {
  const overlay = variant === 'overlay'
  const { user } = useAuth()
  const location = useLocation()

  function navClass({ isActive }: { isActive: boolean }) {
    if (overlay) {
      return isActive ? 'font-semibold text-surface' : 'text-surface/80 hover:text-surface'
    }
    return isActive ? 'font-semibold text-foreground' : 'text-muted hover:text-foreground'
  }

  const onAuthPage = location.pathname === '/login' || location.pathname === '/register'
  const loginHref = onAuthPage
    ? location.pathname + location.search
    : withReturnUrl('/login', location.pathname + location.search)

  return (
    <header className={overlay ? 'absolute inset-x-0 top-0 z-10' : 'border-b border-border'}>
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link
          to="/"
          className={`font-serif text-2xl font-semibold ${overlay ? 'text-surface' : 'text-foreground'}`}
        >
          Tale
        </Link>
        <NavLink to="/library" className={navClass}>
          Library
        </NavLink>
        <NavLink to="/my-books" className={navClass}>
          My Books
        </NavLink>
        <NavLink to="/my-library" className={navClass}>
          My Library
        </NavLink>

        {user ? (
          <UserMenu userName={user.userName} overlay={overlay} />
        ) : (
          <Link
            to={loginHref}
            className={`ml-auto inline-flex items-center gap-2 rounded-full border px-4 py-2 font-semibold ${
              overlay
                ? 'border-surface/40 text-surface hover:bg-surface/10'
                : 'border-border text-foreground hover:border-primary hover:text-primary-hover'
            }`}
          >
            <LogIn size={18} aria-hidden="true" />
            Log in
          </Link>
        )}
      </nav>
    </header>
  )
}

export default Navbar
