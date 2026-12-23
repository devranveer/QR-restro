
import { useEffect, useMemo, useState } from 'react'
import styles from './Payments.module.css'
import { getOrders } from '../../services/orders'

function formatOrderId(order) {
    const date =
        order.order_date ||
        order.created_at?.slice(0, 10) ||
        ''

    return `#${date.replace(/-/g, '')}-${String(order.order_no).padStart(3, '0')}`
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(amount || 0))
}

function formatDate(date) {
    if (!date) return 'N/A'

    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function Payments() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [filter, setFilter] = useState('ALL')
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedOrder, setSelectedOrder] = useState(null)

    // Fetch orders from the existing admin API.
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

    // Open the browser print dialog after the invoice is rendered.
    useEffect(() => {
        if (!selectedOrder) return

        const timer = window.setTimeout(() => {
            window.print()
        }, 300)

        return () => window.clearTimeout(timer)
    }, [selectedOrder])

    // Close the invoice after the print dialog closes.
    useEffect(() => {
        function handleAfterPrint() {
            setSelectedOrder(null)
        }

        window.addEventListener('afterprint', handleAfterPrint)

        return () => {
            window.removeEventListener('afterprint', handleAfterPrint)
        }
    }, [])

    function handleInvoice(order) {
        setSelectedOrder(order)
    }

    // Payment summary excludes cancelled orders.
    const paymentSummary = useMemo(() => {
        const validOrders = orders.filter(
            (order) => order.status !== 'CANCELLED'
        )

        return {
            count: validOrders.length,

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
        }
    }, [orders])

    // Search by order ID or customer name, then apply payment filter.
    const filteredOrders = orders.filter((order) => {
        const query = searchQuery.trim().toLowerCase()

        const orderId = formatOrderId(order).toLowerCase()
        const customerName = (order.customer_name || '').toLowerCase()

        const matchesSearch =
            orderId.includes(query) ||
            customerName.includes(query)

        const matchesFilter =
            filter === 'ALL' || order.payment_status === filter

        return matchesSearch && matchesFilter
    })

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div>
                    <h2>Payments & Invoices</h2>
                    <p>Track restaurant payments and order invoices.</p>
                </div>
            </div>

            {/* Payment summary */}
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

            {/* Payment records */}
            <section className={styles.ordersSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h3>Payment Records</h3>
                        <p>Payment information from customer orders.</p>
                    </div>

                    <div className={styles.filterControls}>
                        <input
                            type="search"
                            placeholder="Search Order ID or Customer..."
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            className={styles.searchInput}
                        />

                        <select
                            value={filter}
                            onChange={(event) =>
                                setFilter(event.target.value)
                            }
                        >
                            <option value="ALL">All Payments</option>
                            <option value="PAID">Paid</option>
                            <option value="PENDING">Pending</option>
                            <option value="FAILED">Failed</option>
                        </select>
                    </div>
                </div>

                {loading && <p>Loading payment records...</p>}

                {error && (
                    <div className={styles.error}>{error}</div>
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
                                    <th>Invoice</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr key={order.id}>
                                        <td>{formatOrderId(order)}</td>
                                        <td>{order.customer_name || 'Guest'}</td>
                                        <td>{order.payment_method || 'N/A'}</td>
                                        <td>{formatCurrency(order.total_amount)}</td>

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

                                        <td>
                                            <div className={styles.invoiceActions}>
                                                <button
                                                    type="button"
                                                    className={styles.printButton}
                                                    onClick={() => handleInvoice(order)}
                                                >
                                                    Print
                                                </button>

                                                <button
                                                    type="button"
                                                    className={styles.downloadButton}
                                                    onClick={() => handleInvoice(order)}
                                                >
                                                    Save as PDF
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Invoice shown only when printing */}
            {selectedOrder && (
                <div className={styles.invoicePrint}>
                    <div className={styles.invoiceHeader}>
                        <h1>Restaurant</h1>
                        <p>INVOICE</p>
                    </div>

                    <div className={styles.invoiceDetails}>
                        <div>
                            <strong>Invoice ID</strong>
                            <p>{formatOrderId(selectedOrder)}</p>
                        </div>

                        <div>
                            <strong>Order Date</strong>
                            <p>
                                {formatDate(
                                    selectedOrder.order_date ||
                                    selectedOrder.created_at
                                )}
                            </p>
                        </div>

                        <div>
                            <strong>Customer</strong>
                            <p>{selectedOrder.customer_name || 'Guest'}</p>
                        </div>

                        <div>
                            <strong>Phone</strong>
                            <p>{selectedOrder.customer_phone || 'N/A'}</p>
                        </div>

                        <div>
                            <strong>Table</strong>
                            <p>{selectedOrder.table_name || 'N/A'}</p>
                        </div>

                        <div>
                            <strong>Payment Method</strong>
                            <p>{selectedOrder.payment_method || 'N/A'}</p>
                        </div>

                        <div>
                            <strong>Payment Status</strong>
                            <p>{selectedOrder.payment_status || 'PENDING'}</p>
                        </div>
                    </div>

                    <table className={styles.invoiceTable}>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Quantity</th>
                                <th>Amount</th>
                            </tr>
                        </thead>

                        <tbody>
                            {(selectedOrder.items || []).map((item, index) => (
                                <tr key={item.id || index}>
                                    <td>
                                        {item.item_name || item.name || 'Item'}
                                    </td>
                                    <td>{item.quantity}</td>
                                    <td>{formatCurrency(item.total_price)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className={styles.invoiceTotals}>
                        <p>
                            <span>Subtotal</span>
                            <strong>{formatCurrency(selectedOrder.subtotal)}</strong>
                        </p>

                        <p>
                            <span>GST</span>
                            <strong>{formatCurrency(selectedOrder.gst_amount)}</strong>
                        </p>

                        <p className={styles.invoiceGrandTotal}>
                            <span>Total</span>
                            <strong>{formatCurrency(selectedOrder.total_amount)}</strong>
                        </p>
                    </div>

                    <div className={styles.invoiceFooter}>
                        <p>Thank you for visiting!</p>
                        <span>Generated by QR-restro</span>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Payments
