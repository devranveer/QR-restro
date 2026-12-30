
import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import useCart from '../../hooks/useCart'
import { placeOrder } from '../../services/publicOrders'
import styles from './Checkout.module.css'

// Format order ID: #20261224-001
function formatOrderId(order) {
    const rawDate =
        order.order_date ||
        order.created_at?.slice(0, 10) ||
        new Date().toISOString().slice(0, 10)

    const formattedDate = String(rawDate).replace(/-/g, '')
    const orderNumber = String(order.order_no).padStart(3, '0')

    return `#${formattedDate}-${orderNumber}`
}

// Format INR currency.
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
    }).format(Number(amount || 0))
}

// Play a pleasant two-tone order success sound.
function playOrderSound(audioContext) {
    if (!audioContext || audioContext.state !== 'running') return

    const notes = [660, 880]

    notes.forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator()
        const gain = audioContext.createGain()

        oscillator.connect(gain)
        gain.connect(audioContext.destination)

        oscillator.type = 'sine'
        oscillator.frequency.value = frequency

        const startTime = audioContext.currentTime + index * 0.18

        gain.gain.setValueAtTime(0.0001, startTime)
        gain.gain.exponentialRampToValueAtTime(
            0.18,
            startTime + 0.03
        )
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            startTime + 0.35
        )

        oscillator.start(startTime)
        oscillator.stop(startTime + 0.36)
    })
}

export default function Checkout() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const tableCode = searchParams.get('table')

    const {
        cartItems,
        subtotal,
        clearCart,
    } = useCart()

    const [customerName, setCustomerName] = useState('')
    const [customerPhone, setCustomerPhone] = useState('')
    const [paymentMethod, setPaymentMethod] = useState('AT_RESTAURANT')

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [order, setOrder] = useState(null)

    const [invoiceItems, setInvoiceItems] = useState([])
    const [invoiceCustomer, setInvoiceCustomer] = useState({
        name: '',
        phone: '',
    })

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        if (!tableCode) {
            setError(
                'Table QR code is missing. Please scan the QR code again.'
            )
            return
        }

        if (cartItems.length === 0) {
            setError('Your cart is empty.')
            return
        }

        if (customerName.trim().length < 2) {
            setError('Please enter your full name.')
            return
        }

        if (!/^[0-9]{10}$/.test(customerPhone)) {
            setError('Enter a valid 10-digit mobile number.')
            return
        }

        setLoading(true)

        // Initialize audio during the user's submit interaction.
        let audioContext = null

        try {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext

            if (AudioContextClass) {
                audioContext = new AudioContextClass()
                await audioContext.resume()
            }
        } catch (audioError) {
            console.warn('Audio initialization failed:', audioError)
            audioContext = null
        }

        try {
            // Save cart details before clearing the cart.
            const savedItems = cartItems.map(item => ({
                id: item.id,
                name: item.name,
                price: Number(item.price),
                quantity: Number(item.quantity),
            }))

            const orderData = {
                table_code: tableCode,
                customer_name: customerName.trim(),
                customer_phone: customerPhone,
                payment_method: paymentMethod,
                idempotency_key: crypto.randomUUID(),
                items: cartItems.map(item => ({
                    menu_item_id: item.id,
                    quantity: item.quantity,
                    notes: null,
                })),
            }

            const result = await placeOrder(orderData)

            // Play sound only after successful order creation.
            try {
                playOrderSound(audioContext)
            } catch (audioError) {
                console.warn('Order sound could not play:', audioError)
            }

            setInvoiceItems(savedItems)

            setInvoiceCustomer({
                name: customerName.trim(),
                phone: customerPhone,
            })

            setOrder(result)
            clearCart()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to place your order. Please try again.'
            )
        } finally {
            setLoading(false)

            if (audioContext) {
                window.setTimeout(() => {
                    audioContext.close().catch(() => { })
                }, 1200)
            }
        }
    }

    // Successful order screen.
    if (order) {
        const orderId = formatOrderId(order)

        const invoiceSubtotal = Number(
            order.subtotal ??
            invoiceItems.reduce(
                (total, item) => total + item.price * item.quantity,
                0
            )
        )

        const gstAmount = Number(order.gst_amount || 0)

        const totalAmount = Number(
            order.total_amount ?? invoiceSubtotal + gstAmount
        )

        const orderDate = order.created_at
            ? new Date(order.created_at).toLocaleString('en-IN')
            : new Date().toLocaleString('en-IN')

        const invoiceTableName =
            order.table_name || 'Table details unavailable'

        return (
            <main className={styles.page}>
                <section className={styles.successCard}>
                    <div className={styles.successIcon}>
                        <svg
                            viewBox="0 0 52 52"
                            className={styles.checkmark}
                            aria-hidden="true"
                        >
                            <circle
                                className={styles.checkCircle}
                                cx="26"
                                cy="26"
                                r="24"
                                fill="none"
                            />

                            <path
                                className={styles.checkPath}
                                fill="none"
                                d="M14 27l8 8 16-18"
                            />
                        </svg>
                    </div>

                    <h1>Order placed successfully!</h1>

                    <p>Your order has been sent to the restaurant.</p>

                    <div className={styles.orderNumber}>
                        Order {orderId}
                    </div>

                    <div className={styles.successDetails}>
                        <p>
                            <span>Order total</span>
                            <strong>{formatCurrency(totalAmount)}</strong>
                        </p>

                        <p>
                            <span>Payment method</span>
                            <strong>
                                {order.payment_method === 'ONLINE'
                                    ? 'Pay Online'
                                    : 'Pay at Restaurant'}
                            </strong>
                        </p>

                        <p>
                            <span>Payment status</span>
                            <strong>{order.payment_status}</strong>
                        </p>

                        <p>
                            <span>Order status</span>
                            <strong>{order.status}</strong>
                        </p>
                    </div>

                    <p className={styles.trackingNote}>
                        Keep this order tracking token safe:
                    </p>

                    <code className={styles.token}>
                        {order.public_token}
                    </code>

                    <p className={styles.smallNote}>
                        Show your order number to the restaurant staff.
                    </p>

                    <div className={styles.successActions}>
                        {/* Customer order tracking button */}
                        <button
                            type="button"
                            className={styles.trackOrderButton}
                            onClick={() =>
                                navigate(
                                    `/track-order/${encodeURIComponent(order.public_token)}` +
                                    (tableCode
                                        ? `?table=${encodeURIComponent(tableCode)}`
                                        : '')
                                )
                            }
                        >
                            Track Your Order
                        </button>

                        <button
                            type="button"
                            className={styles.invoiceButton}
                            onClick={() => window.print()}
                        >
                            Download Invoice
                        </button>

                        <button
                            type="button"
                            className={styles.menuButton}
                            onClick={() =>
                                navigate(
                                    `/menu?table=${encodeURIComponent(tableCode)}`
                                )
                            }
                        >
                            Back to Menu
                        </button>
                    </div>
                </section>

                {/* Printable invoice */}
                <section className={styles.invoicePrint}>
                    <header className={styles.invoiceHeader}>
                        <div>
                            <h1>
                                {order.restaurant_name || 'Restaurant'}
                            </h1>
                            <p>Order Invoice</p>
                        </div>

                        <div className={styles.invoiceLabel}>
                            <strong>INVOICE</strong>
                            <span>{orderId}</span>
                        </div>
                    </header>

                    <div className={styles.invoiceMeta}>
                        <div>
                            <strong>Bill to</strong>
                            <p>{invoiceCustomer.name}</p>
                            <p>+91 {invoiceCustomer.phone}</p>
                        </div>

                        <div>
                            <strong>Order details</strong>
                            <p>Date: {orderDate}</p>
                            <p>Table: {invoiceTableName}</p>
                            <p>
                                Payment: {order.payment_method === 'ONLINE'
                                    ? 'Online'
                                    : 'Pay at Restaurant'}
                            </p>
                        </div>
                    </div>

                    <table className={styles.invoiceTable}>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Price</th>
                                <th>Qty</th>
                                <th>Total</th>
                            </tr>
                        </thead>

                        <tbody>
                            {invoiceItems.map((item, index) => (
                                <tr key={`${item.id}-${index}`}>
                                    <td>{item.name}</td>
                                    <td>{formatCurrency(item.price)}</td>
                                    <td>{item.quantity}</td>
                                    <td>
                                        {formatCurrency(
                                            item.price * item.quantity
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className={styles.invoiceTotals}>
                        <p>
                            <span>Subtotal</span>
                            <strong>
                                {formatCurrency(invoiceSubtotal)}
                            </strong>
                        </p>

                        <p>
                            <span>GST</span>
                            <strong>{formatCurrency(gstAmount)}</strong>
                        </p>

                        <p className={styles.invoiceGrandTotal}>
                            <span>Grand Total</span>
                            <strong>{formatCurrency(totalAmount)}</strong>
                        </p>
                    </div>

                    <footer className={styles.invoiceFooter}>
                        <strong>Thank you for dining with us!</strong>
                        <p>
                            This is a computer-generated order invoice.
                        </p>
                    </footer>
                </section>
            </main>
        )
    }

    // Empty cart screen.
    if (cartItems.length === 0) {
        return (
            <main className={styles.page}>
                <section className={styles.emptyCard}>
                    <h1>Your cart is empty</h1>
                    <p>Add some food items before checkout.</p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                `/menu?table=${encodeURIComponent(tableCode || '')}`
                            )
                        }
                    >
                        Explore Menu
                    </button>
                </section>
            </main>
        )
    }

    // Checkout form.
    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <header className={styles.header}>
                    <p className={styles.eyebrow}>ALMOST THERE</p>
                    <h1>Checkout</h1>
                    <p>Enter your details to place your order.</p>
                </header>

                <div className={styles.layout}>
                    <form
                        className={styles.form}
                        onSubmit={handleSubmit}
                    >
                        <section className={styles.card}>
                            <h2>Customer details</h2>

                            <label htmlFor="customerName">
                                Full name
                            </label>

                            <input
                                id="customerName"
                                type="text"
                                value={customerName}
                                onChange={event =>
                                    setCustomerName(event.target.value)
                                }
                                placeholder="Enter your name"
                                minLength={2}
                                maxLength={100}
                                required
                            />

                            <label htmlFor="customerPhone">
                                Mobile number
                            </label>

                            <div className={styles.phoneInput}>
                                <span>+91</span>

                                <input
                                    id="customerPhone"
                                    type="tel"
                                    inputMode="numeric"
                                    value={customerPhone}
                                    onChange={event =>
                                        setCustomerPhone(
                                            event.target.value
                                                .replace(/\D/g, '')
                                                .slice(0, 10)
                                        )
                                    }
                                    placeholder="10-digit mobile number"
                                    maxLength={10}
                                    required
                                />
                            </div>
                        </section>

                        <section className={styles.card}>
                            <h2>Payment method</h2>

                            <label className={styles.paymentOption}>
                                <input
                                    type="radio"
                                    name="payment"
                                    value="AT_RESTAURANT"
                                    checked={
                                        paymentMethod === 'AT_RESTAURANT'
                                    }
                                    onChange={() =>
                                        setPaymentMethod('AT_RESTAURANT')
                                    }
                                />

                                <span>
                                    <strong>Pay at Restaurant</strong>
                                    <small>
                                        Pay at the counter after your meal.
                                    </small>
                                </span>
                            </label>

                            <label className={styles.paymentOption}>
                                <input
                                    type="radio"
                                    name="payment"
                                    value="ONLINE"
                                    checked={paymentMethod === 'ONLINE'}
                                    onChange={() =>
                                        setPaymentMethod('ONLINE')
                                    }
                                />

                                <span>
                                    <strong>Pay Online</strong>
                                    <small>
                                        Online payment gateway integration will follow.
                                    </small>
                                </span>
                            </label>
                        </section>

                        {error && (
                            <div className={styles.error}>
                                {error}
                            </div>
                        )}

                        <button
                            className={styles.submitButton}
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? 'Placing order...' : 'Place Order'}
                        </button>
                    </form>

                    <aside className={styles.card}>
                        <h2>Order summary</h2>

                        {cartItems.map(item => (
                            <div
                                className={styles.summaryItem}
                                key={item.id}
                            >
                                <div>
                                    <strong>{item.name}</strong>
                                    <small>Qty: {item.quantity}</small>
                                </div>

                                <span>
                                    {formatCurrency(
                                        Number(item.price) * item.quantity
                                    )}
                                </span>
                            </div>
                        ))}

                        <div className={styles.totalRow}>
                            <span>Subtotal</span>
                            <strong>{formatCurrency(subtotal)}</strong>
                        </div>

                        <p className={styles.taxNote}>
                            GST will be calculated by the restaurant server.
                            The final total may include GST.
                        </p>
                    </aside>
                </div>
            </div>
        </main>
    )
}
