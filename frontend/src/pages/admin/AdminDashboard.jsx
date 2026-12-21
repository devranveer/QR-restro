
import useAuth from '../../hooks/useAuth'
import styles from './AdminDashboard.module.css'

// Main admin dashboard page.
function AdminDashboard() {
    // Get logged-in admin information and logout function.
    const { user, logout } = useAuth()

    // Handle admin logout.
    async function handleLogout() {
        try {
            await logout()
            window.location.href = '/login'
        } catch (error) {
            console.error('Logout failed:', error)
        }
    }

    return (
        <div className={styles.dashboard}>
            {/* Sidebar */}
            <aside className={styles.sidebar}>
                <div className={styles.brand}>
                    QR-restro
                </div>

                <p className={styles.sectionLabel}>MAIN MENU</p>

                <nav className={styles.navigation}>
                    <div className={`${styles.navItem} ${styles.active}`}>
                        <span>Overview</span>
                    </div>

                    <div className={styles.navItem}>Orders</div>
                    <div className={styles.navItem}>Menu Management</div>
                    <div className={styles.navItem}>Categories</div>
                    <div className={styles.navItem}>Tables & QR Codes</div>
                    <div className={styles.navItem}>Customers</div>
                </nav>

                <p className={styles.sectionLabel}>MANAGEMENT</p>

                <nav className={styles.navigation}>
                    <div className={styles.navItem}>Payments & Invoices</div>
                    <div className={styles.navItem}>Analytics</div>
                    <div className={styles.navItem}>Restaurant Settings</div>
                </nav>

                {/* Logout button */}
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
                        <h1>Overview</h1>
                        <p>Welcome back to your restaurant dashboard.</p>
                    </div>

                    <div className={styles.adminInfo}>
                        <div className={styles.avatar}>A</div>

                        <div>
                            <strong>Administrator</strong>
                            <p>{user?.email}</p>
                        </div>
                    </div>
                </header>

                {/* Dashboard content */}
                <section className={styles.content}>
                    <h2>Dashboard overview</h2>

                    <p className={styles.emptyMessage}>
                        Your restaurant dashboard is ready.
                        We'll connect live orders, revenue and analytics here.
                    </p>
                </section>
            </main>
        </div>
    )
}

export default AdminDashboard
