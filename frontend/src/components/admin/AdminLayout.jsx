
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

import useAuth from '../../hooks/useAuth'
import useOutlet from '../../hooks/useOutlet'
import styles from './AdminLayout.module.css'

const navigationGroups = [
    {
        title: 'MAIN MENU',
        links: [
            { name: 'Overview', path: '/admin' },
            { name: 'Outlets', path: '/admin/outlets' },
            { name: 'Orders', path: '/admin/orders' },
            { name: 'Kitchen Dashboard', path: '/admin/kitchen' },
            { name: 'Menu Management', path: '/admin/menu' },
            { name: 'Categories', path: '/admin/categories' },
            { name: 'Tables & QR Codes', path: '/admin/tables' },
            { name: 'Customers', path: '/admin/customers' },
        ],
    },
    {
        title: 'MANAGEMENT',
        links: [
            { name: 'Payments & Invoices', path: '/admin/payments' },
            { name: 'Analytics', path: '/admin/analytics' },
            { name: 'Restaurant Settings', path: '/admin/settings' },
        ],
    },
]

function AdminLayout() {
    const { user, logout } = useAuth()
    const {
        outlets,
        selectedOutletId,
        selectedOutlet,
        loading: outletsLoading,
        selectOutlet,
    } = useOutlet()
    const [menuOpen, setMenuOpen] = useState(false)

    function closeMenu() {
        setMenuOpen(false)
    }

    async function handleLogout() {
        try {
            await logout()
        } catch (error) {
            console.error('Logout failed:', error)
        } finally {
            window.location.href = '/login'
        }
    }

    return (
        <div className={styles.layout}>

            {/* Fixed mobile topbar */}
            <div className={styles.mobileTopbar}>
                <button
                    type="button"
                    className={styles.menuButton}
                    onClick={() => setMenuOpen(prev => !prev)}
                    aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>

                <div className={styles.mobileBrand}>
                    QR-restro
                </div>
            </div>

            {/* Sidebar overlay */}
            {menuOpen && (
                <button
                    type="button"
                    className={styles.sidebarOverlay}
                    onClick={closeMenu}
                    aria-label="Close navigation menu"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''
                    }`}
            >
                <div className={styles.brand}>QR-restro</div>

                {selectedOutlet && (
                    <div className={styles.sidebarOutlet}>
                        <span>Active outlet</span>
                        <strong>{selectedOutlet.name}</strong>
                    </div>
                )}

                {navigationGroups.map(group => (
                    <div className={styles.navGroup} key={group.title}>
                        <p className={styles.sectionLabel}>
                            {group.title}
                        </p>

                        <nav className={styles.navigation}>
                            {group.links.map(link => (
                                <NavLink
                                    key={link.path}
                                    to={link.path}
                                    end={link.path === '/admin'}
                                    onClick={closeMenu}
                                    className={({ isActive }) =>
                                        `${styles.navItem} ${isActive ? styles.active : ''
                                        }`
                                    }
                                >
                                    {link.name}
                                </NavLink>
                            ))}
                        </nav>
                    </div>
                ))}

                <button
                    className={styles.logoutButton}
                    onClick={handleLogout}
                >
                    Log out
                </button>
            </aside>

            {/* Main content */}
            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <div>
                        <h1>QR-restro Admin</h1>
                        <p>Manage every outlet from one place.</p>
                    </div>

                    <div className={styles.headerRight}>
                        <div className={styles.outletSwitcher}>
                            <label htmlFor="outlet-select">
                                Current Outlet
                            </label>
                            <select
                                id="outlet-select"
                                className={styles.outletSelect}
                                value={selectedOutletId}
                                onChange={(event) =>
                                    selectOutlet(event.target.value)
                                }
                                disabled={outletsLoading || outlets.length === 0}
                            >
                                {outlets.length === 0 && (
                                    <option value="">No outlets</option>
                                )}
                                {outlets.map((outlet) => (
                                    <option key={outlet.id} value={outlet.id}>
                                        {outlet.name}
                                        {outlet.is_active ? '' : ' (Paused)'}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.adminInfo}>
                            <div className={styles.avatar}>A</div>
                            <div>
                                <strong>Administrator</strong>
                                <p>{user?.email}</p>
                            </div>
                        </div>
                    </div>
                </header>

                <div className={styles.pageContent}>
                    {selectedOutletId ? (
                        <Outlet key={selectedOutletId} />
                    ) : (
                        <div className={styles.outletLoading}>
                            {outletsLoading
                                ? 'Loading outlets...'
                                : 'No outlet is available yet.'}
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}

export default AdminLayout
