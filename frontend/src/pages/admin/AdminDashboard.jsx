
import { useEffect, useState } from 'react'

import SalesChart from '../../components/admin/SalesChart'
import TopSellingItems from '../../components/admin/TopSellingItems'
import QuickActions from '../../components/admin/QuickActions'

import {
    getOrders,
    updateOrderStatus,
} from '../../services/orders'

import { getTables } from '../../services/tables'

import styles from './AdminDashboard.module.css'

const ORDER_STATUSES = [
    'NEW',
    'ACCEPTED',
    'PREPARING',
    'READY',
    'COMPLETED',
    'CANCELLED',
]

// Generate a readable, date-based order ID.
function formatOrderId(order) {
    const rawDate = order.order_date || order.created_at?.slice(0, 10)
    const formattedDate = String(rawDate || '').replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    if (formattedDate.length !== 8) {
        return `#${orderNumber}`
    }

    return `#${formattedDate}-${orderNumber}`
}

function AdminDashboard() {
    const [orders, setOrders] = useState([])
    const [tables, setTables] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [updatingOrder, setUpdatingOrder] = useState(null)

    useEffect(() => {
        async function fetchDashboardData() {
            try {
                setLoading(true)
                setError('')

                const [ordersData, tablesData] = await Promise.all([
                    getOrders(),
                    getTables(),
                ])

                setOrders(Array.isArray(ordersData) ? ordersData : [])
                setTables(Array.isArray(tablesData) ? tablesData : [])
            } catch (err) {
                console.error('Dashboard loading error:', err)

                setError(
                    err.response?.data?.detail ||
                    'Unable to load dashboard data. Please refresh.'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchDashboardData()
    }, [])

    // Update an order's status through the backend.
    async function handleStatusChange(orderId, newStatus) {
        try {
            setUpdatingOrder(orderId)
            setError('')
            setSuccess('')

            const updatedOrder = await updateOrderStatus(
                orderId,
                newStatus
            )

            setOrders(previous =>
                previous.map(order =>
                    order.id === orderId
                        ? { ...order, ...updatedOrder }
                        : order
                )
            )

            setSuccess('Order status updated successfully.')
        } catch (err) {
            console.error('Failed to update order status:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to update order status.'
            )
        } finally {
            setUpdatingOrder(null)
        }
    }

    // Get today's date in local YYYY-MM-DD format.
    const formatDate = date => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')

        return `${year}-${month}-${day}`
    }

    const today = formatDate(new Date())

    const todayOrders = orders.filter(
        order => String(order.order_date).slice(0, 10) === today
    )

    const pendingStatuses = [
        'NEW',
        'ACCEPTED',
        'PREPARING',
        'READY',
    ]

    const pendingOrders = todayOrders.filter(
        order => pendingStatuses.includes(order.status)
    )

    const activeTables = tables.filter(table => table.is_active)

    const todayRevenue = todayOrders
        .filter(order => order.status !== 'CANCELLED')
        .reduce(
            (total, order) => total + Number(order.total_amount || 0),
            0
        )

    const recentOrders = [...orders]
        .sort(
            (a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
        )
        .slice(0, 5)

    // Revenue for the last seven days.
    const weeklyOrders = orders.filter(order => {
        const orderDate = String(order.order_date).slice(0, 10)
        const date = new Date(`${orderDate}T00:00:00`)
        const startDate = new Date()

        startDate.setHours(0, 0, 0, 0)
        startDate.setDate(startDate.getDate() - 6)

        return (
            date >= startDate &&
            date <= new Date() &&
            order.status !== 'CANCELLED'
        )
    })

    const salesData = Array.from({ length: 7 }, (_, index) => {
        const date = new Date()

        date.setHours(0, 0, 0, 0)
        date.setDate(date.getDate() - (6 - index))

        const dateKey = formatDate(date)

        const revenue = weeklyOrders
            .filter(order =>
                String(order.order_date).slice(0, 10) === dateKey
            )
            .reduce(
                (total, order) => total + Number(order.total_amount || 0),
                0
            )

        return {
            day: date.toLocaleDateString('en-IN', {
                weekday: 'short',
            }),
            revenue,
        }
    })

    // Calculate top-selling items.
    const itemSales = {}

    weeklyOrders.forEach(order => {
        (order.items || []).forEach(item => {
            const name = item.item_name || 'Unknown Item'

            if (!itemSales[name]) {
                itemSales[name] = {
                    id: name,
                    name,
                    orders: 0,
                    revenue: 0,
                }
            }

            itemSales[name].orders += Number(item.quantity || 0)
            itemSales[name].revenue += Number(item.total_price || 0)
        })
    })

    const topItems = Object.values(itemSales)
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 5)

    const formatCurrency = amount =>
        new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 2,
        }).format(amount)

    const formatStatus = status =>
        status
            ? status.charAt(0) + status.slice(1).toLowerCase()
            : '-'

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

            {/* Update messages */}
            {error && (
                <p role="alert" style={{ color: '#dc2626' }}>
                    {error}
                </p>
            )}

            {success && (
                <p role="status" style={{ color: '#356b3b' }}>
                    {success}
                </p>
            )}

            {/* Statistics cards */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <p>Total Orders</p>
                    <h3>{loading ? '...' : todayOrders.length}</h3>
                    <span>Today's orders</span>
                </div>

                <div className={styles.statCard}>
                    <p>Today's Revenue</p>
                    <h3>
                        {loading ? '...' : formatCurrency(todayRevenue)}
                    </h3>
                    <span>Non-cancelled order value</span>
                </div>

                <div className={styles.statCard}>
                    <p>Active Tables</p>
                    <h3>{loading ? '...' : activeTables.length}</h3>
                    <span>Enabled restaurant tables</span>
                </div>

                <div className={styles.statCard}>
                    <p>Pending Orders</p>
                    <h3>{loading ? '...' : pendingOrders.length}</h3>
                    <span>Today's orders needing attention</span>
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
                            {loading ? (
                                <tr>
                                    <td colSpan="5">Loading orders...</td>
                                </tr>
                            ) : recentOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="5">
                                        No orders found.
                                    </td>
                                </tr>
                            ) : (
                                recentOrders.map(order => (
                                    <tr key={order.id}>
                                        <td>{formatOrderId(order)}</td>

                                        <td>{order.table_name}</td>

                                        <td>
                                            {(order.items || []).reduce(
                                                (total, item) =>
                                                    total + Number(item.quantity || 0),
                                                0
                                            )} Items
                                        </td>

                                        <td>
                                            {formatCurrency(
                                                Number(order.total_amount || 0)
                                            )}
                                        </td>

                                        <td>
                                            <select
                                                value={order.status}
                                                disabled={updatingOrder === order.id}
                                                onChange={event =>
                                                    handleStatusChange(
                                                        order.id,
                                                        event.target.value
                                                    )
                                                }
                                                aria-label={`Update status for order ${formatOrderId(order)}`}
                                                style={{
                                                    border: '1px solid #e2e5dc',
                                                    background: '#fffefa',
                                                    color: '#293b2b',
                                                    borderRadius: '7px',
                                                    padding: '8px 10px',
                                                    font: 'inherit',
                                                    fontSize: '13px',
                                                    cursor: updatingOrder === order.id
                                                        ? 'wait'
                                                        : 'pointer',
                                                    opacity: updatingOrder === order.id
                                                        ? 0.6
                                                        : 1,
                                                    maxWidth: '145px',
                                                }}
                                            >
                                                {ORDER_STATUSES.map(status => (
                                                    <option
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {formatStatus(status)}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Sales chart */}
            <SalesChart
                data={salesData}
                loading={loading}
            />

            {/* Top-selling items */}
            <TopSellingItems
                items={topItems}
                loading={loading}
            />

            {/* Quick navigation */}
            <QuickActions />

        </section>
    )
}

export default AdminDashboard
