import { useEffect, useMemo, useRef, useState } from 'react'
import {
    Bell,
    BellOff,
    CheckCheck,
    ChefHat,
    Clock3,
    Play,
    RefreshCw,
} from 'lucide-react'

import useOutlet from '../../hooks/useOutlet'
import { getOrders, updateOrderStatus } from '../../services/orders'
import styles from './Kitchen.module.css'

const ACTIVE_STATUSES = ['NEW', 'ACCEPTED', 'PREPARING', 'READY']

const FILTERS = [
    { key: 'ACTIVE', label: 'Active Queue' },
    { key: 'NEW', label: 'New' },
    { key: 'ACCEPTED', label: 'Accepted' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'READY', label: 'Ready' },
    { key: 'COMPLETED', label: 'Completed' },
]

function formatOrderId(order) {
    const rawDate = order.order_date || order.created_at?.slice(0, 10)
    const formattedDate = String(rawDate || '').replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    if (formattedDate.length !== 8) {
        return `#${orderNumber}`
    }

    return `#${formattedDate}-${orderNumber}`
}

function formatTime(date) {
    if (!date) return '—'

    return new Date(date).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
    })
}

function orderQuantity(order) {
    return (order.items || []).reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    )
}

function orderNotes(order) {
    return (order.items || [])
        .map((item) => item.notes)
        .filter((note) => note && note.trim())
}

function nextAction(status) {
    if (status === 'NEW') {
        return { label: 'Accept Order', nextStatus: 'ACCEPTED' }
    }

    if (status === 'ACCEPTED') {
        return { label: 'Start Preparing', nextStatus: 'PREPARING' }
    }

    if (status === 'PREPARING') {
        return { label: 'Mark Ready', nextStatus: 'READY' }
    }

    if (status === 'READY') {
        return { label: 'Mark Completed', nextStatus: 'COMPLETED' }
    }

    return null
}

function playChime() {
    try {
        const AudioContext =
            window.AudioContext || window.webkitAudioContext

        if (!AudioContext) return

        const context = new AudioContext()
        const now = context.currentTime

        ;[660, 880].forEach((frequency, index) => {
            const oscillator = context.createOscillator()
            const gain = context.createGain()

            oscillator.type = 'sine'
            oscillator.frequency.value = frequency
            oscillator.connect(gain)
            gain.connect(context.destination)

            const start = now + index * 0.16
            gain.gain.setValueAtTime(0.0001, start)
            gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22)

            oscillator.start(start)
            oscillator.stop(start + 0.24)
        })

        setTimeout(() => context.close(), 900)
    } catch {
        // Audio is optional; ignore browser autoplay restrictions.
    }
}

function Kitchen() {
    const { selectedOutlet } = useOutlet()

    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [filter, setFilter] = useState('ACTIVE')
    const [updatingId, setUpdatingId] = useState(null)
    const [soundEnabled, setSoundEnabled] = useState(true)
    const [lastUpdated, setLastUpdated] = useState(null)

    const knownOrderIds = useRef(new Set())
    const hasLoadedOnce = useRef(false)
    const soundEnabledRef = useRef(true)

    useEffect(() => {
        soundEnabledRef.current = soundEnabled
    }, [soundEnabled])

    useEffect(() => {
        let active = true

        async function loadOrders(showLoader = false) {
            if (showLoader && active) {
                setRefreshing(true)
            }

            try {
                const data = await getOrders()
                if (!active) return

                const list = Array.isArray(data) ? data : []
                const hasNewOrder = list.some(
                    (order) =>
                        order.status === 'NEW' &&
                        !knownOrderIds.current.has(order.id)
                )

                if (
                    hasLoadedOnce.current &&
                    hasNewOrder &&
                    soundEnabledRef.current
                ) {
                    playChime()
                }

                knownOrderIds.current = new Set(
                    list.map((order) => order.id)
                )
                hasLoadedOnce.current = true

                setOrders(list)
                setError('')
                setLastUpdated(new Date())
            } catch (err) {
                if (!active) return

                setError(
                    err.response?.data?.detail ||
                    'Unable to load kitchen orders.'
                )
            } finally {
                if (active) {
                    setLoading(false)
                    setRefreshing(false)
                }
            }
        }

        loadOrders()

        const timer = setInterval(() => loadOrders(), 10000)

        return () => {
            active = false
            clearInterval(timer)
        }
    }, [])

    async function handleRefresh() {
        try {
            setRefreshing(true)
            const data = await getOrders()
            const list = Array.isArray(data) ? data : []

            knownOrderIds.current = new Set(
                list.map((order) => order.id)
            )

            setOrders(list)
            setError('')
            setLastUpdated(new Date())
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to refresh kitchen orders.'
            )
        } finally {
            setRefreshing(false)
        }
    }

    async function handleStatusUpdate(order, nextStatus) {
        try {
            setUpdatingId(order.id)
            setError('')
            setSuccess('')

            const updated = await updateOrderStatus(order.id, nextStatus)

            setOrders((previous) =>
                previous.map((item) =>
                    item.id === order.id ? updated : item
                )
            )

            setSuccess(
                `${formatOrderId(order)} marked ${nextStatus.toLowerCase()}.`
            )
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to update this order.'
            )
        } finally {
            setUpdatingId(null)
        }
    }

    const counts = useMemo(
        () => ({
            NEW: orders.filter((order) => order.status === 'NEW').length,
            ACCEPTED: orders.filter(
                (order) => order.status === 'ACCEPTED'
            ).length,
            PREPARING: orders.filter(
                (order) => order.status === 'PREPARING'
            ).length,
            READY: orders.filter((order) => order.status === 'READY')
                .length,
            ACTIVE: orders.filter((order) =>
                ACTIVE_STATUSES.includes(order.status)
            ).length,
            COMPLETED: orders.filter(
                (order) => order.status === 'COMPLETED'
            ).length,
        }),
        [orders]
    )

    const filteredOrders = useMemo(() => {
        const list = orders.filter((order) => {
            if (filter === 'ACTIVE') {
                return ACTIVE_STATUSES.includes(order.status)
            }

            return order.status === filter
        })

        // Kitchen queue: oldest active orders first; history newest first.
        return [...list].sort((a, b) => {
            const aTime = new Date(a.created_at || 0).getTime()
            const bTime = new Date(b.created_at || 0).getTime()

            if (filter === 'COMPLETED') return bTime - aTime
            return aTime - bTime
        })
    }, [orders, filter])

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div>
                    <div className={styles.titleRow}>
                        <h2>Kitchen Dashboard</h2>
                        {selectedOutlet && (
                            <span className={styles.outletTag}>
                                {selectedOutlet.name}
                            </span>
                        )}
                    </div>
                    <p>
                        Live kitchen queue — accept orders, start preparing,
                        mark them ready and complete.
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={`${styles.iconButton} ${
                            soundEnabled ? styles.soundOn : ''
                        }`}
                        onClick={() => setSoundEnabled((value) => !value)}
                        title={
                            soundEnabled
                                ? 'Disable sound alerts'
                                : 'Enable sound alerts'
                        }
                        aria-label="Toggle sound alerts"
                    >
                        {soundEnabled ? (
                            <Bell size={17} />
                        ) : (
                            <BellOff size={17} />
                        )}
                    </button>

                    <button
                        type="button"
                        className={styles.refreshButton}
                        onClick={handleRefresh}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing ? styles.spinning : ''
                            }
                        />
                        {refreshing ? 'Refreshing...' : 'Refresh'}
                    </button>
                </div>
            </div>

            <div className={styles.statsGrid}>
                <div className={`${styles.statCard} ${styles.newCard}`}>
                    <span>New Orders</span>
                    <strong>{counts.NEW}</strong>
                </div>
                <div className={styles.statCard}>
                    <span>Accepted</span>
                    <strong>{counts.ACCEPTED}</strong>
                </div>
                <div className={`${styles.statCard} ${styles.prepCard}`}>
                    <span>Preparing</span>
                    <strong>{counts.PREPARING}</strong>
                </div>
                <div className={`${styles.statCard} ${styles.readyCard}`}>
                    <span>Ready</span>
                    <strong>{counts.READY}</strong>
                </div>
                <div className={`${styles.statCard} ${styles.doneCard}`}>
                    <span>Completed</span>
                    <strong>{counts.COMPLETED}</strong>
                </div>
            </div>

            <div className={styles.toolbar}>
                <div className={styles.filters}>
                    {FILTERS.map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            className={`${styles.filterButton} ${
                                filter === item.key
                                    ? styles.activeFilter
                                    : ''
                            }`}
                            onClick={() => setFilter(item.key)}
                        >
                            {item.label}
                            {item.key === 'ACTIVE' && (
                                <span>{counts.ACTIVE}</span>
                            )}
                        </button>
                    ))}
                </div>

                <div className={styles.liveStatus}>
                    <span className={styles.liveDot} />
                    Auto-refreshing every 10s
                    {lastUpdated && (
                        <>
                            {' · '}
                            Updated {formatTime(lastUpdated)}
                        </>
                    )}
                </div>
            </div>

            {error && (
                <div className={`${styles.alert} ${styles.error}`}>
                    {error}
                </div>
            )}

            {success && (
                <div className={`${styles.alert} ${styles.success}`}>
                    <CheckCheck size={17} />
                    {success}
                </div>
            )}

            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <div className={styles.tableHeaderTitle}>
                        <ChefHat size={19} />
                        <h3>
                            {FILTERS.find((item) => item.key === filter)
                                ?.label || 'Orders'}{' '}
                            <span>({filteredOrders.length})</span>
                        </h3>
                    </div>
                </div>

                {loading ? (
                    <div className={styles.message}>
                        Loading kitchen orders...
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className={styles.empty}>
                        <ChefHat size={32} />
                        <h4>No orders in this queue</h4>
                        <p>
                            New orders will appear here automatically.
                        </p>
                    </div>
                ) : (
                    <div className={styles.tableWrapper}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Order Time</th>
                                    <th>Table</th>
                                    <th>Ordered Items</th>
                                    <th>Quantity</th>
                                    <th>Special Instructions</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((order) => {
                                    const action = nextAction(
                                        order.status
                                    )
                                    const notes = orderNotes(order)
                                    const isUpdating =
                                        updatingId === order.id

                                    return (
                                        <tr key={order.id}>
                                            <td>
                                                <span
                                                    className={
                                                        styles.orderId
                                                    }
                                                >
                                                    {formatOrderId(order)}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        styles.timeCell
                                                    }
                                                >
                                                    <Clock3 size={14} />
                                                    {formatTime(
                                                        order.created_at
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        styles.tableBadge
                                                    }
                                                >
                                                    {order.table_name ||
                                                        '—'}
                                                </span>
                                            </td>
                                            <td>
                                                <ul
                                                    className={
                                                        styles.itemsList
                                                    }
                                                >
                                                    {(order.items || []).map(
                                                        (item) => (
                                                            <li
                                                                key={
                                                                    item.id
                                                                }
                                                            >
                                                                <span>
                                                                    {
                                                                        item.item_name
                                                                    }
                                                                </span>
                                                                <small>
                                                                    ×
                                                                    {
                                                                        item.quantity
                                                                    }
                                                                </small>
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            </td>
                                            <td>
                                                <span
                                                    className={
                                                        styles.qtyBadge
                                                    }
                                                >
                                                    {orderQuantity(order)}
                                                </span>
                                            </td>
                                            <td>
                                                {notes.length > 0 ? (
                                                    <ul
                                                        className={
                                                            styles.notesList
                                                        }
                                                    >
                                                        {notes.map(
                                                            (
                                                                note,
                                                                index
                                                            ) => (
                                                                <li
                                                                    key={
                                                                        index
                                                                    }
                                                                >
                                                                    {note}
                                                                </li>
                                                            )
                                                        )}
                                                    </ul>
                                                ) : (
                                                    <span
                                                        className={
                                                            styles.muted
                                                        }
                                                    >
                                                        —
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={`${
                                                        styles.statusBadge
                                                    } ${
                                                        styles[
                                                            `status${order.status}`
                                                        ] || ''
                                                    }`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>
                                            <td>
                                                {action ? (
                                                    <button
                                                        type="button"
                                                        className={`${styles.actionButton} ${
                                                            styles[
                                                                `action${order.status}`
                                                            ] || ''
                                                        }`}
                                                        onClick={() =>
                                                            handleStatusUpdate(
                                                                order,
                                                                action.nextStatus
                                                            )
                                                        }
                                                        disabled={
                                                            isUpdating
                                                        }
                                                    >
                                                        <Play size={14} />
                                                        {isUpdating
                                                            ? 'Updating...'
                                                            : action.label}
                                                    </button>
                                                ) : (
                                                    <span
                                                        className={
                                                            styles.muted
                                                        }
                                                    >
                                                        {order.status ===
                                                        'COMPLETED'
                                                            ? 'Done'
                                                            : 'No action'}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Kitchen
