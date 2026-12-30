
import { useEffect, useMemo, useState } from 'react'
import styles from './Orders.module.css'

import {
    getOrders,
    updateOrderStatus,
} from '../../services/orders'

const ORDER_STATUSES = [
    'NEW',
    'ACCEPTED',
    'PREPARING',
    'READY',
    'COMPLETED',
    'CANCELLED',
]

// Generate a unique-looking display ID using date + daily order number.
function formatOrderId(order) {
    const rawDate = order.order_date || order.created_at?.slice(0, 10)
    const formattedDate = String(rawDate || '').replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    if (formattedDate.length !== 8) {
        return `#${orderNumber}`
    }

    return `#${formattedDate}-${orderNumber}`
}

function formatAmount(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(amount || 0))
}

function formatDate(date) {
    if (!date) return '-'

    return new Date(date).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

function formatStatus(status) {
    return status
        ? status.charAt(0) + status.slice(1).toLowerCase()
        : '-'
}

function Orders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [updatingOrder, setUpdatingOrder] = useState(null)

    const [filter, setFilter] = useState('ALL')
    const [search, setSearch] = useState('')
    const [selectedOrder, setSelectedOrder] = useState(null)

    async function fetchOrders() {
        try {
            setLoading(true)
            setError('')

            const data = await getOrders()
            setOrders(data)

        } catch (err) {
            console.error('Failed to fetch orders:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to load orders.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        let active = true

        getOrders()
            .then((data) => {
                if (active) setOrders(data)
            })
            .catch((err) => {
                if (active) {
                    setError(
                        err.response?.data?.detail ||
                        'Unable to load orders.'
                    )
                }
            })
            .finally(() => {
                if (active) setLoading(false)
            })

        return () => {
            active = false
        }
    }, [])

    async function handleStatusChange(orderId, newStatus) {
        try {
            setUpdatingOrder(orderId)
            setError('')
            setSuccess('')

            const updatedOrder = await updateOrderStatus(
                orderId,
                newStatus
            )

            setOrders((previous) =>
                previous.map((order) =>
                    order.id === orderId
                        ? { ...order, ...updatedOrder }
                        : order
                )
            )

            if (selectedOrder?.id === orderId) {
                setSelectedOrder((previous) => ({
                    ...previous,
                    ...updatedOrder,
                }))
            }

            setSuccess('Order status updated successfully.')

        } catch (err) {
            console.error('Failed to update order:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to update order status.'
            )
        } finally {
            setUpdatingOrder(null)
        }
    }

    const statistics = useMemo(() => {
        return {
            total: orders.length,

            new: orders.filter(
                (order) => order.status === 'NEW'
            ).length,

            preparing: orders.filter(
                (order) => order.status === 'PREPARING'
            ).length,

            completed: orders.filter(
                (order) => order.status === 'COMPLETED'
            ).length,
        }
    }, [orders])

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const matchesFilter =
                filter === 'ALL' || order.status === filter

            const searchText = search.toLowerCase()

            const matchesSearch =
                formatOrderId(order).toLowerCase().includes(searchText) ||
                String(order.order_no).includes(searchText) ||
                order.customer_name?.toLowerCase().includes(searchText) ||
                order.table_name?.toLowerCase().includes(searchText) ||
                order.customer_phone?.includes(searchText)

            return matchesFilter && matchesSearch
        })
    }, [orders, filter, search])

    return (
        <section className={styles.content}>

            {/* Page Header */}
            <div className={styles.pageHeader}>
                <div>
                    <h2>Orders Management</h2>
                    <p>
                        View and manage your restaurant orders.
                    </p>
                </div>

                <button
                    className={styles.refreshButton}
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : '↻ Refresh Orders'}
                </button>
            </div>

            {/* Statistics */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span>Total Orders</span>
                    <h3>{statistics.total}</h3>
                </div>

                <div className={styles.statCard}>
                    <span>New Orders</span>
                    <h3>{statistics.new}</h3>
                </div>

                <div className={styles.statCard}>
                    <span>Preparing</span>
                    <h3>{statistics.preparing}</h3>
                </div>

                <div className={styles.statCard}>
                    <span>Completed</span>
                    <h3>{statistics.completed}</h3>
                </div>
            </div>

            {/* Messages */}
            {error && (
                <div role="alert" className={styles.errorMessage}>
                    {error}
                </div>
            )}

            {success && (
                <div className={styles.successMessage}>
                    {success}
                </div>
            )}

            {/* Orders Section */}
            <div className={styles.orderSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h3>All Orders</h3>
                        <p>
                            Manage incoming and previous orders.
                        </p>
                    </div>
                </div>

                {/* Search and Filters */}
                <div className={styles.filters}>
                    <input
                        type="text"
                        placeholder="Search order, customer or table..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                    <select
                        value={filter}
                        onChange={(event) =>
                            setFilter(event.target.value)
                        }
                    >
                        <option value="ALL">All Orders</option>

                        {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {formatStatus(status)}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Orders Table */}
                {loading ? (
                    <p className={styles.emptyMessage}>
                        Loading orders...
                    </p>
                ) : filteredOrders.length > 0 ? (
                    <div className={styles.tableWrapper}>
                        <table className={styles.ordersTable}>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Table</th>
                                    <th>Items</th>
                                    <th>Amount</th>
                                    <th>Payment</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            <strong>
                                                {formatOrderId(order)}
                                            </strong>

                                            <small className={styles.dateText}>
                                                {formatDate(order.created_at)}
                                            </small>
                                        </td>

                                        <td>
                                            <strong>
                                                {order.customer_name}
                                            </strong>

                                            <small className={styles.dateText}>
                                                {order.customer_phone}
                                            </small>
                                        </td>

                                        <td>{order.table_name}</td>

                                        <td>
                                            {order.items?.length || 0} items
                                        </td>

                                        <td>
                                            <strong>
                                                {formatAmount(order.total_amount)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span className={styles.paymentStatus}>
                                                {formatStatus(order.payment_status)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`${styles.statusBadge} ${styles[order.status?.toLowerCase()] || ''}`}
                                            >
                                                {formatStatus(order.status)}
                                            </span>
                                        </td>

                                        <td>
                                            <div className={styles.actionButtons}>
                                                <button
                                                    className={styles.viewButton}
                                                    onClick={() =>
                                                        setSelectedOrder(order)
                                                    }
                                                >
                                                    View
                                                </button>

                                                <select
                                                    value={order.status}
                                                    disabled={updatingOrder === order.id}
                                                    onChange={(event) =>
                                                        handleStatusChange(
                                                            order.id,
                                                            event.target.value
                                                        )
                                                    }
                                                >
                                                    {ORDER_STATUSES.map((status) => (
                                                        <option
                                                            key={status}
                                                            value={status}
                                                        >
                                                            {formatStatus(status)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className={styles.emptyMessage}>
                        {orders.length === 0
                            ? 'No orders received yet.'
                            : 'No orders match your search or filter.'}
                    </p>
                )}
            </div>

            {/* Order Details Popup */}
            {selectedOrder && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <div className={styles.modalHeader}>
                            <div>
                                <h3>
                                    {formatOrderId(selectedOrder)}
                                </h3>

                                <p>
                                    {formatDate(selectedOrder.created_at)}
                                </p>
                            </div>

                            <button
                                className={styles.closeButton}
                                onClick={() => setSelectedOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className={styles.customerDetails}>
                            <p>
                                <strong>Customer:</strong>{' '}
                                {selectedOrder.customer_name}
                            </p>

                            <p>
                                <strong>Phone:</strong>{' '}
                                {selectedOrder.customer_phone}
                            </p>

                            <p>
                                <strong>Table:</strong>{' '}
                                {selectedOrder.table_name}
                            </p>
                        </div>

                        <h4 className={styles.itemsHeading}>
                            Ordered Items
                        </h4>

                        <div className={styles.itemsList}>
                            {selectedOrder.items?.map((item) => (
                                <div
                                    className={styles.itemRow}
                                    key={item.id}
                                >
                                    <div>
                                        <strong>{item.item_name}</strong>

                                        <small>
                                            {item.quantity} × {formatAmount(item.unit_price)}
                                        </small>

                                        {item.notes && (
                                            <small>
                                                Note: {item.notes}
                                            </small>
                                        )}
                                    </div>

                                    <strong>
                                        {formatAmount(item.total_price)}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className={styles.billDetails}>
                            <p>
                                Subtotal
                                <strong>
                                    {formatAmount(selectedOrder.subtotal)}
                                </strong>
                            </p>

                            <p>
                                GST
                                <strong>
                                    {formatAmount(selectedOrder.gst_amount)}
                                </strong>
                            </p>

                            <p className={styles.totalAmount}>
                                Total
                                <strong>
                                    {formatAmount(selectedOrder.total_amount)}
                                </strong>
                            </p>
                        </div>

                        <div className={styles.paymentDetails}>
                            <p>
                                <strong>Payment Method:</strong>{' '}
                                {formatStatus(selectedOrder.payment_method)}
                            </p>

                            <p>
                                <strong>Payment Status:</strong>{' '}
                                {formatStatus(selectedOrder.payment_status)}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}

export default Orders
