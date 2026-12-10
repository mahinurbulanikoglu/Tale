import { Link, NavLink } from 'react-router'

// variant: "default" krem zeminli normal menü; "overlay" açılış ekranında
// videonun üstünde duran şeffaf, krem yazılı menü.
type NavbarProps = {
  variant?: 'default' | 'overlay'
}

function Navbar({ variant = 'default' }: NavbarProps) {
  const overlay = variant === 'overlay'

  // Aktif sayfanın bağlantısı belirgin ve kalın, diğerleri soluk görünür.
  function navClass({ isActive }: { isActive: boolean }) {
    if (overlay) {
      return isActive ? 'font-semibold text-surface' : 'text-surface/80 hover:text-surface'
    }
    return isActive ? 'font-semibold text-foreground' : 'text-muted hover:text-foreground'
  }

  return (
    <header className={overlay ? 'absolute inset-x-0 top-0 z-10' : 'border-b border-border'}>
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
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
        {/* İkon seti henüz seçilmedi; şimdilik yazı. */}
        <NavLink to="/login" className={(s) => `ml-auto ${navClass(s)}`}>
          Log in
        </NavLink>
      </nav>
    </header>
  )
}

export default Navbar
