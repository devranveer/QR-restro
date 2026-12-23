
import { useEffect, useMemo, useState } from 'react'
import { getOrders } from '../../services/orders'
import styles from './Customers.module.css'

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(amount || 0)
}

function formatDate(date) {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function Customers() {
    const [orders, setOrders] = useState([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function loadOrders() {
            try {
                setLoading(true)
                const data = await getOrders()
                setOrders(Array.isArray(data) ? data : [])
            } catch (err) {
                setError(
                    err.response?.data?.detail ||
                    'Unable to load customer data.'
                )
            } finally {
                setLoading(false)
            }
        }

        loadOrders()
    }, [])

    // Identify customers using their phone numbers.
    const customers = useMemo(() => {
        const customerMap = new Map()

        orders.forEach((order) => {
            // Normalize phone number to avoid spaces and formatting differences.
            const phone = (order.customer_phone || '').replace(/\D/g, '')

            // Skip orders without a valid phone number.
            if (!phone) return

            if (!customerMap.has(phone)) {
                customerMap.set(phone, {
                    phone,
                    name: order.customer_name || 'Unknown Customer',
                    totalOrders: 0,
                    totalSpent: 0,
                    lastOrder: order.created_at,
                })
            }

            const customer = customerMap.get(phone)

            customer.totalOrders += 1

            if (order.status !== 'CANCELLED') {
                customer.totalSpent += Number(order.total_amount || 0)
            }

            if (
                order.created_at &&
                (!customer.lastOrder ||
                    new Date(order.created_at) > new Date(customer.lastOrder))
            ) {
                customer.lastOrder = order.created_at
            }
        })

        return Array.from(customerMap.values()).sort(
            (a, b) => b.totalOrders - a.totalOrders
        )
    }, [orders])

    const filteredCustomers = customers.filter((customer) => {
        const searchText = search.toLowerCase()

        return (
            customer.name.toLowerCase().includes(searchText) ||
            customer.phone.includes(searchText)
        )
    })

    const totalRevenue = orders.reduce((total, order) => {
        if (order.status === 'CANCELLED') return total
        return total + Number(order.total_amount || 0)
    }, 0)

    // Repeat customer = same phone number with more than one order.
    const repeatCustomers = customers.filter(
        (customer) => customer.totalOrders > 1
    )

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <div>
                    <h1>Customers</h1>
                    <p>Manage customers and identify repeat customers.</p>
                </div>

                <input
                    type="text"
                    className={styles.search}
                    placeholder="Search name or phone..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className={styles.stats}>
                <div className={styles.statCard}>
                    <p>Total Customers</p>
                    <h2>{customers.length}</h2>
                </div>

                <div className={styles.statCard}>
                    <p>Total Orders</p>
                    <h2>{orders.length}</h2>
                </div>

                <div className={styles.statCard}>
                    <p>Total Revenue</p>
                    <h2>{formatCurrency(totalRevenue)}</h2>
                </div>

                <div className={styles.statCard}>
                    <p>Repeat Customers</p>
                    <h2>{repeatCustomers.length}</h2>
                </div>
            </div>

            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <h2>Customer List</h2>
                </div>

                {loading ? (
                    <div className={styles.message}>
                        Loading customers...
                    </div>
                ) : error ? (
                    <div className={`${styles.message} ${styles.error}`}>
                        {error}
                    </div>
                ) : filteredCustomers.length === 0 ? (
                    <div className={styles.empty}>
                        No customers found.
                    </div>
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Phone Number</th>
                                    <th>Total Orders</th>
                                    <th>Total Spent</th>
                                    <th>Last Order</th>
                                    <th>Customer Type</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCustomers.map((customer) => (
                                    <tr key={customer.phone}>
                                        <td className={styles.customerName}>
                                            {customer.name}
                                        </td>

                                        <td className={styles.customerPhone}>
                                            {customer.phone}
                                        </td>

                                        <td>{customer.totalOrders}</td>

                                        <td>
                                            {formatCurrency(customer.totalSpent)}
                                        </td>

                                        <td>
                                            {formatDate(customer.lastOrder)}
                                        </td>

                                        <td>
                                            {customer.totalOrders > 1 ? (
                                                <span className={styles.repeatBadge}>
                                                    Repeat Customer
                                                </span>
                                            ) : (
                                                <span className={styles.newBadge}>
                                                    New Customer
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Customers
