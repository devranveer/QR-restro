
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Admin pages
import Login from './pages/admin/Login'
import AdminDashboard from './pages/admin/AdminDashboard'
import Tables from './pages/admin/Tables'
import Orders from './pages/admin/Orders'
import Categories from './pages/admin/Categories'
import MenuItems from './pages/admin/MenuItems'
import Customers from './pages/admin/Customers'
import Payments from './pages/admin/Payments'

// Admin components
import ProtectedRoute from './routes'
import AdminLayout from './components/admin/AdminLayout'

// Customer pages
import Menu from './pages/customer/Menu'
import Cart from './pages/customer/Cart'
import Checkout from './pages/customer/Checkout'

// Placeholder for sections under development.
function AdminPlaceholder({ title }) {
    return (
        <section>
            <h2>{title}</h2>
            <p>This section is under development.</p>
        </section>
    )
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Customer routes */}
                <Route path="/menu" element={<Menu />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />

                {/* Admin login */}
                <Route path="/login" element={<Login />} />

                {/* Protected admin routes */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />

                        <Route path="orders" element={<Orders />} />
                        <Route path="menu" element={<MenuItems />} />
                        <Route path="categories" element={<Categories />} />
                        <Route path="tables" element={<Tables />} />
                        <Route path="customers" element={<Customers />} />

                        {/* Payments & Invoices */}
                        <Route
                            path="payments"
                            element={<Payments />}
                        />

                        {/* Sections under development */}
                        <Route
                            path="analytics"
                            element={
                                <AdminPlaceholder title="Analytics" />
                            }
                        />

                        <Route
                            path="settings"
                            element={
                                <AdminPlaceholder title="Restaurant Settings" />
                            }
                        />
                    </Route>
                </Route>

                {/* Fallback route */}
                <Route
                    path="*"
                    element={<Navigate to="/login" replace />}
                />
            </Routes>
        </BrowserRouter>
    )
}

export default App
