
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// Admin pages
import Login from './pages/admin/Login'
import AdminDashboard from './pages/admin/AdminDashboard'
import Tables from './pages/admin/Tables'
import Orders from './pages/admin/Orders'
import Kitchen from './pages/admin/Kitchen'
import Categories from './pages/admin/Categories'
import MenuItems from './pages/admin/MenuItems'
import Customers from './pages/admin/Customers'
import Payments from './pages/admin/Payments'
import Analytics from './pages/admin/Analytics'
import RestaurantSettings from './pages/admin/RestaurantSettings'
import Outlets from './pages/admin/Outlets'

// Admin components
import ProtectedRoute from './routes'
import AdminLayout from './components/admin/AdminLayout'

// Customer pages
import Menu from './pages/customer/Menu'
import Cart from './pages/customer/Cart'
import Checkout from './pages/customer/Checkout'
import OrderTracking from './pages/customer/OrderTracking'

function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Customer routes */}
                <Route path="/menu" element={<Menu />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />

                {/* Customer order tracking */}
                <Route
                    path="/track-order/:trackingToken"
                    element={<OrderTracking />}
                />

                {/* Admin login */}
                <Route path="/login" element={<Login />} />

                {/* Protected admin routes */}
                <Route element={<ProtectedRoute />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />

                        <Route path="outlets" element={<Outlets />} />
                        <Route path="orders" element={<Orders />} />
                        <Route path="kitchen" element={<Kitchen />} />
                        <Route path="menu" element={<MenuItems />} />
                        <Route path="categories" element={<Categories />} />
                        <Route path="tables" element={<Tables />} />
                        <Route path="customers" element={<Customers />} />

                        {/* Payments & Invoices */}
                        <Route path="payments" element={<Payments />} />

                        {/* Analytics Dashboard */}
                        <Route path="analytics" element={<Analytics />} />

                        {/* Restaurant Settings */}
                        <Route
                            path="settings"
                            element={<RestaurantSettings />}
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
