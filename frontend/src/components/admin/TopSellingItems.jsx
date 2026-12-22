
import styles from './TopSellingItems.module.css'

// Temporary sample data.
// Later, we will fetch this information from the backend.
const topItems = [
    {
        id: 1,
        name: 'Paneer Butter Masala',
        category: 'Main Course',
        orders: 86,
        revenue: 12900,
    },
    {
        id: 2,
        name: 'Veg Biryani',
        category: 'Rice & Biryani',
        orders: 72,
        revenue: 10800,
    },
    {
        id: 3,
        name: 'Masala Dosa',
        category: 'South Indian',
        orders: 58,
        revenue: 8700,
    },
    {
        id: 4,
        name: 'Butter Naan',
        category: 'Breads',
        orders: 45,
        revenue: 2250,
    },
]

// Displays the restaurant's most popular menu items.
function TopSellingItems() {
    return (
        <div className={styles.itemsCard}>
            <div className={styles.itemsHeader}>
                <div>
                    <h2>Top Selling Items</h2>
                    <p>Your most popular menu items.</p>
                </div>

                <span className={styles.periodLabel}>This Week</span>
            </div>

            <div className={styles.itemsList}>
                {topItems.map((item, index) => (
                    <div className={styles.itemRow} key={item.id}>
                        {/* Item ranking */}
                        <div className={styles.itemRank}>
                            #{index + 1}
                        </div>

                        {/* Item information */}
                        <div className={styles.itemInfo}>
                            <h3>{item.name}</h3>
                            <p>{item.category}</p>
                        </div>

                        {/* Sales information */}
                        <div className={styles.itemStats}>
                            <strong>{item.orders} orders</strong>
                            <span>
                                ₹{item.revenue.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default TopSellingItems
