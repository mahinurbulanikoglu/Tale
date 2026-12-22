import { Link, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { withReturnUrl } from '../../lib/returnUrl'
import Footer from '../Footer'
import Navbar from '../Navbar'
import UserMenu from '../UserMenu'
import LibrarySidebar from './LibrarySidebar'

// Keşif sayfaları: geniş ekranda sol kenar çubuğu, dar ekranda üst menü.
function LibraryLayout() {
  const { user } = useAuth()
  const location = useLocation()

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="lg:hidden">
        <Navbar />
      </div>
      <div className="flex flex-1">
        <LibrarySidebar />
        <div className="min-w-0 flex-1 px-4 pt-6 pb-18 md:px-12">
          <div className="hidden items-center justify-end gap-4.5 lg:flex">
            <Link to="/my-books" className="font-semibold text-primary-hover hover:text-foreground">
              My Books
            </Link>
            {user ? (
              <UserMenu userName={user.userName} overlay={false} />
            ) : (
              <Link
                to={withReturnUrl('/login', location.pathname + location.search)}
                className="rounded-full border border-border px-4 py-2 font-semibold text-foreground hover:border-primary hover:text-primary-hover"
              >
                Log in
              </Link>
            )}
          </div>
          <main>
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default LibraryLayout
