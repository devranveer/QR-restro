
import { NavLink, Outlet } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import styles from './AdminLayout.module.css'

// Navigation links for the admin dashboard.
const navigationGroups = [
    {
        title: 'MAIN MENU',
        links: [
            { name: 'Overview', path: '/admin' },
            { name: 'Orders', path: '/admin/orders' },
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

// Shared layout for all protected admin pages.
function AdminLayout() {
    const { user, logout } = useAuth()

    async function handleLogout() {
        try {
            await logout()
            window.location.href = '/login'
        } catch (error) {
            console.error('Logout failed:', error)
        }
    }

    return (
        <div className={styles.layout}>
            <aside className={styles.sidebar}>
                <div className={styles.brand}>QR-restro</div>

                {navigationGroups.map((group) => (
                    <div className={styles.navGroup} key={group.title}>
                        <p className={styles.sectionLabel}>{group.title}</p>

                        <nav className={styles.navigation}>
                            {group.links.map((link) => (
                                <NavLink
                                    key={link.path}
                                    to={link.path}
                                    end={link.path === '/admin'}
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

            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <div>
                        <h1>QR-restro Admin</h1>
                        <p>Manage your restaurant from one place.</p>
                    </div>

                    <div className={styles.adminInfo}>
                        <div className={styles.avatar}>A</div>
                        <div>
                            <strong>Administrator</strong>
                            <p>{user?.email}</p>
                        </div>
                    </div>
                </header>

                <div className={styles.pageContent}>
                    <Outlet />
                </div>
            </main>
        </div>
    )
}

export default AdminLayout
