import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const returnUrl = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />
  }

  return <Outlet />
}

export default ProtectedRoute
