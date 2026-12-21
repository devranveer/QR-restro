
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/admin/Login'
import ProtectedRoute from './routes'
import AdminDashboard from './pages/admin/AdminDashboard'

// Main application routing configuration.
function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Admin login page */}
                <Route path="/login" element={<Login />} />

                {/* Protected admin section */}
                <Route element={<ProtectedRoute />}>
                    <Route
                        path="/admin"
                        element={<AdminDashboard />}
                    />
                </Route>

                {/* Redirect unknown URLs to the login page */}
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App
