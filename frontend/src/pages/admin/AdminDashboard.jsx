
import SalesChart from '../../components/admin/SalesChart'
import TopSellingItems from '../../components/admin/TopSellingItems'
import QuickActions from '../../components/admin/QuickActions'
import styles from './AdminDashboard.module.css'

// Main admin dashboard page.
// Sidebar, header and logout are handled by AdminLayout.
function AdminDashboard() {
    return (
        <section className={styles.content}>

            {/* Dashboard heading */}
            <div className={styles.sectionHeader}>
                <div>
                    <h2>Dashboard Overview</h2>
                    <p>
                        Here's what's happening at your restaurant today.
                    </p>
                </div>

                <span className={styles.dateLabel}>
                    Today's Summary
                </span>
            </div>

            {/* Statistics cards */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <p>Total Orders</p>
                    <h3>128</h3>
                    <span>Today's orders</span>
                </div>

                <div className={styles.statCard}>
                    <p>Today's Revenue</p>
                    <h3>₹24,500</h3>
                    <span>Today's earnings</span>
                </div>

                <div className={styles.statCard}>
                    <p>Active Tables</p>
                    <h3>08</h3>
                    <span>Currently occupied</span>
                </div>

                <div className={styles.statCard}>
                    <p>Pending Orders</p>
                    <h3>12</h3>
                    <span>Need attention</span>
                </div>
            </div>

            {/* Recent orders */}
            <div className={styles.recentOrders}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h2>Recent Orders</h2>
                        <p>Latest orders from your restaurant.</p>
                    </div>
                </div>

                <div className={styles.tableWrapper}>
                    <table className={styles.ordersTable}>
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Table</th>
                                <th>Items</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr>
                                <td>#ORD-001</td>
                                <td>Table 01</td>
                                <td>2 Items</td>
                                <td>₹450</td>
                                <td>
                                    <span className={styles.statusCompleted}>
                                        Completed
                                    </span>
                                </td>
                            </tr>

                            <tr>
                                <td>#ORD-002</td>
                                <td>Table 03</td>
                                <td>3 Items</td>
                                <td>₹680</td>
                                <td>
                                    <span className={styles.statusPending}>
                                        Pending
                                    </span>
                                </td>
                            </tr>

                            <tr>
                                <td>#ORD-003</td>
                                <td>Table 05</td>
                                <td>1 Item</td>
                                <td>₹220</td>
                                <td>
                                    <span className={styles.statusPreparing}>
                                        Preparing
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Weekly sales chart */}
            <SalesChart />

            {/* Top selling menu items */}
            <TopSellingItems />

            {/* Quick action shortcuts */}
            <QuickActions />

        </section>
    )
}

export default AdminDashboard
