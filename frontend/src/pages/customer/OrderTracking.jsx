
import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import {
    CheckCircle2,
    ChefHat,
    PackageCheck,
    XCircle,
    RefreshCw,
    UtensilsCrossed,
} from 'lucide-react'

import { getTrackedOrder } from '../../services/orderTracking'
import styles from './OrderTracking.module.css'


const ORDER_STEPS = [
    {
        status: 'NEW',
        label: 'Order Received',
        description: 'Your order has been received.',
        icon: CheckCircle2,
    },
    {
        status: 'ACCEPTED',
        label: 'Order Accepted',
        description: 'The restaurant has accepted your order.',
        icon: CheckCircle2,
    },
    {
        status: 'PREPARING',
        label: 'Preparing',
        description: 'Your food is being prepared.',
        icon: ChefHat,
    },
    {
        status: 'READY',
        label: 'Ready',
        description: 'Your order is ready.',
        icon: PackageCheck,
    },
    {
        status: 'COMPLETED',
        label: 'Completed',
        description: 'Your order has been completed.',
        icon: UtensilsCrossed,
    },
]


function formatOrderId(order) {
    const rawDate =
        order.order_date ||
        order.created_at?.slice(0, 10) ||
        ''

    const formattedDate = String(rawDate).replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    if (formattedDate.length !== 8) {
        return `#${orderNumber}`
    }

    return `#${formattedDate}-${orderNumber}`
}


function formatStatus(status) {
    return String(status || '')
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
}


function formatCurrency(value) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(value || 0))
}


function formatDate(value) {
    if (!value) return ''

    return new Date(value).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    })
}


function getStatusIndex(status) {
    return ORDER_STEPS.findIndex(
        (step) => step.status === status
    )
}


export default function OrderTracking() {
    const { trackingToken } = useParams()
    const [searchParams] = useSearchParams()
    const tableCodeFromUrl = searchParams.get('table')

    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let isMounted = true

        async function fetchOrder() {
            try {
                const data = await getTrackedOrder(trackingToken)

                if (isMounted) {
                    setOrder(data)
                    setError('')
                }
            } catch (err) {
                if (isMounted) {
                    setError(
                        err.response?.data?.detail ||
                        'Unable to load your order. Please try again.'
                    )
                }
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        fetchOrder()

        const interval = setInterval(fetchOrder, 15000)

        return () => {
            isMounted = false
            clearInterval(interval)
        }
    }, [trackingToken])

    const menuTableCode =
        order?.table_code || tableCodeFromUrl || ''

    const menuPath = menuTableCode
        ? `/menu?table=${encodeURIComponent(menuTableCode)}`
        : '/menu'

    if (loading) {
        return (
            <main className={styles.page}>
                <div className={styles.messageCard}>
                    <RefreshCw className={styles.loadingIcon} size={30} />
                    <h2>Loading your order...</h2>
                    <p>Please wait while we fetch your order details.</p>
                </div>
            </main>
        )
    }

    if (error || !order) {
        return (
            <main className={styles.page}>
                <div className={styles.messageCard}>
                    <XCircle size={42} className={styles.errorIcon} />
                    <h2>Order Not Found</h2>
                    <p>{error || 'We could not find this order.'}</p>

                    <Link to={menuPath} className={styles.backButton}>
                        Back to Menu
                    </Link>
                </div>
            </main>
        )
    }

    const isCancelled = order.status === 'CANCELLED'
    const currentStep = getStatusIndex(order.status)

    return (
        <main className={styles.page}>
            <div className={styles.container}>

                <header className={styles.header}>
                    <span className={styles.eyebrow}>
                        ORDER TRACKING
                    </span>

                    <h1>Track Your Order</h1>

                    <p>
                        Follow your order as it moves through the kitchen.
                    </p>
                </header>

                <section className={styles.orderCard}>
                    <div className={styles.orderTop}>
                        <div>
                            <span className={styles.mutedLabel}>
                                ORDER NUMBER
                            </span>

                            <h2>{formatOrderId(order)}</h2>
                        </div>

                        <span
                            className={`${styles.statusBadge} ${
                                isCancelled ? styles.cancelledBadge : ''
                            }`}
                        >
                            {formatStatus(order.status)}
                        </span>
                    </div>

                    <div className={styles.orderMeta}>
                        <div>
                            <span>Table</span>
                            <strong>{order.table_name}</strong>
                        </div>

                        <div>
                            <span>Order placed</span>
                            <strong>{formatDate(order.created_at)}</strong>
                        </div>
                    </div>

                    <div className={styles.divider} />

                    {isCancelled ? (
                        <div className={styles.cancelled}>
                            <XCircle size={34} />
                            <h3>Order Cancelled</h3>
                            <p>
                                This order has been cancelled.
                                Please contact the restaurant for assistance.
                            </p>
                        </div>
                    ) : (
                        <div className={styles.timeline}>
                            {ORDER_STEPS.map((step, index) => {
                                const Icon = step.icon

                                const completed = currentStep >= index
                                const active = currentStep === index

                                return (
                                    <div
                                        key={step.status}
                                        className={`${styles.timelineItem} ${completed ? styles.completed : ''
                                            } ${active ? styles.active : ''}`}
                                    >
                                        <div className={styles.timelineIcon}>
                                            <Icon size={19} />
                                        </div>

                                        <div className={styles.timelineContent}>
                                            <h3>{step.label}</h3>
                                            <p>{step.description}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    <div className={styles.divider} />

                    <div className={styles.paymentRow}>
                        <span>Payment status</span>
                        <strong>{formatStatus(order.payment_status)}</strong>
                    </div>
                </section>

                <section className={styles.itemsCard}>
                    <h2>Your Order</h2>

                    {order.items.map((item, index) => (
                        <div
                            className={styles.itemRow}
                            key={`${item.item_name}-${index}`}
                        >
                            <div>
                                <strong>{item.item_name}</strong>
                            </div>

                            <span>× {item.quantity}</span>
                        </div>
                    ))}

                    <div className={styles.divider} />

                    <div className={styles.totalRow}>
                        <span>Total Amount</span>
                        <strong>{formatCurrency(order.total_amount)}</strong>
                    </div>
                </section>

                <footer className={styles.footer}>
                    <p>
                        This page automatically refreshes every 15 seconds.
                    </p>

                    <Link to={menuPath} className={styles.backButton}>
                        Back to Menu
                    </Link>
                </footer>

            </div>
        </main>
    )
}
