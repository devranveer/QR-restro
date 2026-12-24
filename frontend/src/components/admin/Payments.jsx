
import { useEffect, useMemo, useState } from 'react'
import styles from './Payments.module.css'
import { getOrders } from '../../services/orders'

// Convert order date and daily order number into a readable ID.
function formatOrderId(order) {
    const date =
        order.order_date ||
        order.created_at?.slice(0, 10) ||
        ''

    const formattedDate = date.replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    return `#${formattedDate}-${orderNumber}`
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(amount || 0))
}

function Payments() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [filter, setFilter] = useState('ALL')

    useEffect(() => {
        async function loadOrders() {
            try {
                setLoading(true)
                setError('')

                const data = await getOrders()
                setOrders(Array.isArray(data) ? data : [])
            } catch (err) {
                console.error('Failed to load payments:', err)
                setError('Unable to load payment records. Please try again.')
            } finally {
                setLoading(false)
            }
        }

        loadOrders()
    }, [])

    const paymentSummary = useMemo(() => {
        const validOrders = orders.filter(
            (order) => order.status !== 'CANCELLED'
        )

        return {
            total: validOrders.reduce(
                (sum, order) => sum + Number(order.total_amount || 0),
                0
            ),
            paid: validOrders
                .filter((order) => order.payment_status === 'PAID')
                .reduce(
                    (sum, order) => sum + Number(order.total_amount || 0),
                    0
                ),
            pending: validOrders
                .filter((order) => order.payment_status === 'PENDING')
                .reduce(
                    (sum, order) => sum + Number(order.total_amount || 0),
                    0
                ),
            count: validOrders.length,
        }
    }, [orders])

    const filteredOrders = orders.filter((order) => {
        if (filter === 'ALL') return true
        return order.payment_status === filter
    })

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div>
                    <h2>Payments & Invoices</h2>
                    <p>Track restaurant payments and order invoices.</p>
                </div>
            </div>

            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <span>Total Orders</span>
                    <strong>{paymentSummary.count}</strong>
                </div>

                <div className={styles.summaryCard}>
                    <span>Total Order Value</span>
                    <strong>{formatCurrency(paymentSummary.total)}</strong>
                </div>

                <div className={styles.summaryCard}>
                    <span>Paid Amount</span>
                    <strong>{formatCurrency(paymentSummary.paid)}</strong>
                </div>

                <div className={styles.summaryCard}>
                    <span>Pending Amount</span>
                    <strong>{formatCurrency(paymentSummary.pending)}</strong>
                </div>
            </div>

            <section className={styles.ordersSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h3>Payment Records</h3>
                        <p>Payment information from customer orders.</p>
                    </div>

                    <select
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                    >
                        <option value="ALL">All Payments</option>
                        <option value="PAID">Paid</option>
                        <option value="PENDING">Pending</option>
                        <option value="FAILED">Failed</option>
                    </select>
                </div>

                {loading && <p>Loading payment records...</p>}

                {error && (
                    <div className={styles.error}>
                        {error}
                    </div>
                )}

                {!loading && !error && filteredOrders.length === 0 && (
                    <div className={styles.emptyState}>
                        No payment records found.
                    </div>
                )}

                {!loading && !error && filteredOrders.length > 0 && (
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Payment Method</th>
                                    <th>Amount</th>
                                    <th>Payment Status</th>
                                    <th>Order Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr key={order.id}>
                                        <td>{formatOrderId(order)}</td>
                                        <td>
                                            {order.customer_name || 'Guest'}
                                        </td>
                                        <td>
                                            {order.payment_method || 'N/A'}
                                        </td>
                                        <td>
                                            {formatCurrency(order.total_amount)}
                                        </td>
                                        <td>
                                            <span
                                                className={`${styles.status} ${order.payment_status === 'PAID'
                                                        ? styles.paid
                                                        : order.payment_status === 'FAILED'
                                                            ? styles.failed
                                                            : styles.pending
                                                    }`}
                                            >
                                                {order.payment_status || 'PENDING'}
                                            </span>
                                        </td>
                                        <td>{order.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    )
}

export default Payments
