
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/admin/Login'
import ProtectedRoute from './routes'
import AdminLayout from './components/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import Tables from './pages/admin/Tables'
import Orders from './pages/admin/Orders'
import Categories from './pages/admin/Categories'
import MenuItems from './pages/admin/MenuItems'

import Menu from './pages/customer/Menu'
import Cart from './pages/customer/Cart'
import Checkout from './pages/customer/Checkout'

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

                        <Route
                            path="customers"
                            element={<AdminPlaceholder title="Customers" />}
                        />

                        <Route
                            path="payments"
                            element={<AdminPlaceholder title="Payments & Invoices" />}
                        />

                        <Route
                            path="analytics"
                            element={<AdminPlaceholder title="Analytics" />}
                        />

                        <Route
                            path="settings"
                            element={<AdminPlaceholder title="Restaurant Settings" />}
                        />
                    </Route>
                </Route>

                {/* Fallback */}
                <Route
                    path="*"
                    element={<Navigate to="/login" replace />}
                />
            </Routes>
        </BrowserRouter>
    )
}

export default App
