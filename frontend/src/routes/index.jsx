
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import useAuth from '../hooks/useAuth'

// Protects admin pages from unauthenticated users.
function ProtectedRoute() {
    const { isAuthenticated, loading } = useAuth()
    const location = useLocation()

    // Wait until the backend authentication check is complete.
    if (loading) {
        return <div>Checking authentication...</div>
    }

    // Redirect unauthenticated users to login.
    // Save the original page so we can return there after login.
    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    // Allow authenticated admins to access protected pages.
    return <Outlet />
}

export default ProtectedRoute
