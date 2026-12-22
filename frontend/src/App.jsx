
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/admin/Login'
import ProtectedRoute from './routes'
import AdminLayout from './components/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import Tables from './pages/admin/Tables'
import Orders from './pages/admin/Orders'

// Temporary component for pages we haven't built yet.
function AdminPlaceholder({ title }) {
    return (
        <section>
            <h2>{title}</h2>
            <p>This section is under development.</p>
        </section>
    )
}

// Main application routing configuration.
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<ProtectedRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />

                        {/* Orders */}
                        <Route path="orders" element={<Orders />} />

                        {/* Other sections */}
                        <Route path="menu" element={<AdminPlaceholder title="Menu Management" />} />
                        <Route path="categories" element={<AdminPlaceholder title="Categories" />} />

                        {/* Tables */}
                        <Route path="tables" element={<Tables />} />

                        <Route path="customers" element={<AdminPlaceholder title="Customers" />} />
                        <Route path="payments" element={<AdminPlaceholder title="Payments & Invoices" />} />
                        <Route path="analytics" element={<AdminPlaceholder title="Analytics" />} />
                        <Route path="settings" element={<AdminPlaceholder title="Restaurant Settings" />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App
