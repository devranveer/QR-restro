
import { useEffect, useMemo, useState } from 'react'
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
} from 'recharts'

import { getOrders } from '../../services/orders'
import styles from './Analytics.module.css'

const COLORS = ['#496b4c', '#d4a64a', '#7896b0', '#bd7770', '#999999']

function currency(value) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(value || 0)
}

function Analytics() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [period, setPeriod] = useState('7')

    useEffect(() => {
        async function loadAnalytics() {
            try {
                setLoading(true)
                setError('')

                const data = await getOrders()
                setOrders(Array.isArray(data) ? data : [])
            } catch (err) {
                console.error('Analytics loading error:', err)
                setError('Unable to load analytics. Please try again.')
            } finally {
                setLoading(false)
            }
        }

        loadAnalytics()
    }, [])

    const analytics = useMemo(() => {
        const today = new Date()
        today.setHours(23, 59, 59, 999)

        const startDate = new Date()
        startDate.setHours(0, 0, 0, 0)
        startDate.setDate(startDate.getDate() - (Number(period) - 1))

        const validOrders = orders.filter((order) => {
            if (order.status === 'CANCELLED') return false

            const dateValue = order.order_date || order.created_at
            if (!dateValue) return false

            const orderDate = new Date(dateValue)

            return (
                !Number.isNaN(orderDate.getTime()) &&
                orderDate >= startDate &&
                orderDate <= today
            )
        })

        const totalRevenue = validOrders.reduce(
            (sum, order) => sum + Number(order.total_amount || 0),
            0
        )

        const paidRevenue = validOrders
            .filter((order) => order.payment_status === 'PAID')
            .reduce(
                (sum, order) => sum + Number(order.total_amount || 0),
                0
            )

        const pendingPayments = validOrders
            .filter((order) => order.payment_status === 'PENDING')
            .reduce(
                (sum, order) => sum + Number(order.total_amount || 0),
                0
            )

        const averageOrderValue = validOrders.length
            ? totalRevenue / validOrders.length
            : 0

        // Revenue trend by day.
        const revenueMap = {}

        for (let i = 0; i < Number(period); i++) {
            const date = new Date(startDate)
            date.setDate(startDate.getDate() + i)

            const key = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, '0'),
                String(date.getDate()).padStart(2, '0'),
            ].join('-')

            revenueMap[key] = {
                date: date.toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                }),
                revenue: 0,
                orders: 0,
            }
        }

        validOrders.forEach((order) => {
            const rawDate = order.order_date || order.created_at
            const date = new Date(rawDate)

            const key = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, '0'),
                String(date.getDate()).padStart(2, '0'),
            ].join('-')

            if (revenueMap[key]) {
                revenueMap[key].revenue += Number(order.total_amount || 0)
                revenueMap[key].orders += 1
            }
        })

        const revenueTrend = Object.values(revenueMap)

        // Order status distribution.
        const statusMap = {}

        validOrders.forEach((order) => {
            const status = order.status || 'UNKNOWN'
            statusMap[status] = (statusMap[status] || 0) + 1
        })

        const statusData = Object.entries(statusMap).map(
            ([name, value]) => ({ name, value })
        )

        // Top-selling items.
        const itemMap = {}

        validOrders.forEach((order) => {
            ; (order.items || []).forEach((item) => {
                const name = item.item_name || item.name || 'Unknown item'
                const quantity = Number(item.quantity || 0)

                itemMap[name] = (itemMap[name] || 0) + quantity
            })
        })

        const topItems = Object.entries(itemMap)
            .map(([name, quantity]) => ({ name, quantity }))
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 5)

        return {
            totalOrders: validOrders.length,
            totalRevenue,
            paidRevenue,
            pendingPayments,
            averageOrderValue,
            revenueTrend,
            statusData,
            topItems,
        }
    }, [orders, period])

    if (loading) {
        return (
            <div className={styles.page}>
                <p className={styles.message}>Loading analytics...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className={styles.page}>
                <div className={styles.error}>{error}</div>
            </div>
        )
    }

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h2>Analytics Dashboard</h2>
                    <p>Understand your restaurant's performance.</p>
                </div>

                <select
                    value={period}
                    onChange={(event) => setPeriod(event.target.value)}
                    className={styles.periodSelect}
                >
                    <option value="7">Last 7 Days</option>
                    <option value="30">Last 30 Days</option>
                    <option value="90">Last 90 Days</option>
                </select>
            </div>

            {/* Summary cards */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span>Total Revenue</span>
                    <strong>{currency(analytics.totalRevenue)}</strong>
                    <small>Excluding cancelled orders</small>
                </div>

                <div className={styles.statCard}>
                    <span>Total Orders</span>
                    <strong>{analytics.totalOrders}</strong>
                    <small>Orders in selected period</small>
                </div>

                <div className={styles.statCard}>
                    <span>Average Order Value</span>
                    <strong>{currency(analytics.averageOrderValue)}</strong>
                    <small>Revenue per order</small>
                </div>

                <div className={styles.statCard}>
                    <span>Pending Payments</span>
                    <strong>{currency(analytics.pendingPayments)}</strong>
                    <small>Awaiting payment</small>
                </div>
            </div>

            {/* Revenue chart */}
            <section className={styles.chartCard}>
                <div className={styles.cardHeader}>
                    <div>
                        <h3>Revenue Overview</h3>
                        <p>Daily order revenue</p>
                    </div>

                    <strong>{currency(analytics.totalRevenue)}</strong>
                </div>

                <div className={styles.chart}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.revenueTrend}>
                            <defs>
                                <linearGradient
                                    id="revenueGradient"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor="#496b4c"
                                        stopOpacity={0.25}
                                    />
                                    <stop
                                        offset="95%"
                                        stopColor="#496b4c"
                                        stopOpacity={0}
                                    />
                                </linearGradient>
                            </defs>

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#eeeeea"
                            />

                            <XAxis
                                dataKey="date"
                                tick={{ fontSize: 11 }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                tickFormatter={(value) =>
                                    `₹${value >= 1000
                                        ? `${(value / 1000).toFixed(1)}k`
                                        : value}`
                                }
                                tick={{ fontSize: 11 }}
                                axisLine={false}
                                tickLine={false}
                                width={55}
                            />

                            <Tooltip
                                formatter={(value) => [
                                    currency(value),
                                    'Revenue',
                                ]}
                            />

                            <Area
                                type="monotone"
                                dataKey="revenue"
                                stroke="#496b4c"
                                strokeWidth={3}
                                fill="url(#revenueGradient)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </section>

            {/* Other analytics */}
            <div className={styles.bottomGrid}>
                <section className={styles.chartCard}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h3>Order Status</h3>
                            <p>Order distribution</p>
                        </div>
                    </div>

                    {analytics.statusData.length === 0 ? (
                        <div className={styles.noData}>No order data available.</div>
                    ) : (
                        <>
                            <div className={styles.pieChart}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={analytics.statusData}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius={55}
                                            outerRadius={85}
                                            paddingAngle={3}
                                        >
                                            {analytics.statusData.map((entry, index) => (
                                                <Cell
                                                    key={entry.name}
                                                    fill={COLORS[index % COLORS.length]}
                                                />
                                            ))}
                                        </Pie>

                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            <div className={styles.legend}>
                                {analytics.statusData.map((item, index) => (
                                    <div key={item.name}>
                                        <span>
                                            <i
                                                style={{
                                                    backgroundColor:
                                                        COLORS[index % COLORS.length],
                                                }}
                                            />
                                            {item.name}
                                        </span>
                                        <strong>{item.value}</strong>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </section>

                <section className={styles.chartCard}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h3>Top Selling Items</h3>
                            <p>Based on quantity ordered</p>
                        </div>
                    </div>

                    {analytics.topItems.length === 0 ? (
                        <div className={styles.noData}>No item data available.</div>
                    ) : (
                        <div className={styles.barChart}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={analytics.topItems}
                                    layout="vertical"
                                    margin={{
                                        left: 10,
                                        right: 15,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                    />

                                    <XAxis type="number" allowDecimals={false} />

                                    <YAxis
                                        type="category"
                                        dataKey="name"
                                        width={100}
                                        tick={{ fontSize: 11 }}
                                    />

                                    <Tooltip />

                                    <Bar
                                        dataKey="quantity"
                                        fill="#496b4c"
                                        radius={[0, 5, 5, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </section>
            </div>

            <section className={styles.paymentSummary}>
                <div>
                    <span>Collected Payments</span>
                    <strong>{currency(analytics.paidRevenue)}</strong>
                </div>

                <div>
                    <span>Pending Payments</span>
                    <strong>{currency(analytics.pendingPayments)}</strong>
                </div>
            </section>
        </div>
    )
}

export default Analytics
