import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { withReturnUrl } from '../lib/returnUrl'
import BrandMark from './BrandMark'
import UserMenu from './UserMenu'

type NavbarProps = {
  variant?: 'default' | 'overlay'
  // overlay'de yazı rengi: koyu zemin üstünde light, açık zemin üstünde dark
  tone?: 'light' | 'dark'
}

function Navbar({ variant = 'default', tone = 'light' }: NavbarProps) {
  const overlay = variant === 'overlay'
  const light = overlay && tone === 'light'
  const { user } = useAuth()
  const location = useLocation()

  function navClass({ isActive }: { isActive: boolean }) {
    if (light) {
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
      <nav className="flex items-center gap-6 px-4 py-4 md:gap-9 md:px-8">
        <BrandMark textClassName={`text-2xl ${light ? 'text-surface' : 'text-foreground'}`} />
        <div className="flex gap-5 md:gap-6">
          <NavLink to="/library" className={navClass}>
            Library
          </NavLink>
          <NavLink to="/my-books" className={navClass}>
            My Books
          </NavLink>
          <NavLink to="/my-library" className={navClass}>
            My Library
          </NavLink>
        </div>

        {user ? (
          <UserMenu userName={user.userName} overlay={light} />
        ) : (
          <div className="ml-auto flex items-center gap-4">
            <Link to={loginHref} className={light ? 'text-surface hover:text-surface/80' : 'text-foreground hover:text-primary-hover'}>
              Log in
            </Link>
            <Link
              to="/register"
              className={`hidden rounded-full border px-4 py-2 font-semibold sm:inline-flex ${
                light
                  ? 'border-surface/40 text-surface hover:bg-surface/10'
                  : 'border-primary/50 text-foreground hover:border-primary hover:text-primary-hover'
              }`}
            >
              Create account
            </Link>
          </div>
        )}
      </nav>
    </header>
  )
}

export default Navbar
