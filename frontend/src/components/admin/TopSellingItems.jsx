
import styles from './TopSellingItems.module.css'

function TopSellingItems({ items = [], loading = false }) {
    return (
        <div className={styles.itemsCard}>
            <div className={styles.itemsHeader}>
                <div>
                    <h2>Top Selling Items</h2>
                    <p>Your most popular menu items.</p>
                </div>

                <span className={styles.periodLabel}>Last 7 Days</span>
            </div>

            <div className={styles.itemsList}>
                {loading ? (
                    <p>Loading top-selling items...</p>
                ) : items.length === 0 ? (
                    <p>No sales data available yet.</p>
                ) : (
                    items.map((item, index) => (
                        <div className={styles.itemRow} key={item.id}>
                            <div className={styles.itemRank}>
                                #{index + 1}
                            </div>

                            <div className={styles.itemInfo}>
                                <h3>{item.name}</h3>
                                <p>{item.orders} items sold</p>
                            </div>

                            <div className={styles.itemStats}>
                                <strong>{item.orders} orders</strong>
                                <span>
                                    ₹{Number(item.revenue).toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}

export default TopSellingItems
