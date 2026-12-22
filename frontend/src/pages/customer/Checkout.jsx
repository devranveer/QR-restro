
import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import useCart from '../../hooks/useCart'
import { placeOrder } from '../../services/publicOrders'
import styles from './Checkout.module.css'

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

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        if (!tableCode) {
            setError('Table QR code is missing. Please scan the QR code again.')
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

        try {
            const orderData = {
                table_code: tableCode,
                customer_name: customerName.trim(),
                customer_phone: customerPhone,
                payment_method: paymentMethod,
                idempotency_key: crypto.randomUUID(),
                items: cartItems.map((item) => ({
                    menu_item_id: item.id,
                    quantity: item.quantity,
                    notes: null,
                })),
            }

            const result = await placeOrder(orderData)

            setOrder(result)
            clearCart()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to place your order. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    if (order) {
        return (
            <main className={styles.page}>
                <section className={styles.successCard}>
                    <div className={styles.successIcon}>✓</div>

                    <h1>Order placed successfully!</h1>

                    <p>Your order has been sent to the restaurant.</p>

                    <div className={styles.orderNumber}>
                        Order #{String(order.order_no).padStart(3, '0')}
                    </div>

                    <div className={styles.successDetails}>
                        <p>
                            <span>Order total</span>
                            <strong>
                                ₹{Number(order.total_amount).toFixed(2)}
                            </strong>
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

                    <button
                        type="button"
                        onClick={() => navigate(
                            `/menu?table=${encodeURIComponent(tableCode)}`
                        )}
                    >
                        Back to Menu
                    </button>
                </section>
            </main>
        )
    }

    if (cartItems.length === 0) {
        return (
            <main className={styles.page}>
                <section className={styles.emptyCard}>
                    <h1>Your cart is empty</h1>
                    <p>Add some food items before checkout.</p>

                    <button
                        type="button"
                        onClick={() => navigate(
                            `/menu?table=${encodeURIComponent(tableCode || '')}`
                        )}
                    >
                        Explore Menu
                    </button>
                </section>
            </main>
        )
    }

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
                                onChange={(event) =>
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
                                    onChange={(event) =>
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
                                    checked={paymentMethod === 'AT_RESTAURANT'}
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

                        {cartItems.map((item) => (
                            <div
                                className={styles.summaryItem}
                                key={item.id}
                            >
                                <div>
                                    <strong>{item.name}</strong>
                                    <small>Qty: {item.quantity}</small>
                                </div>

                                <span>
                                    ₹{(
                                        Number(item.price) * item.quantity
                                    ).toFixed(2)}
                                </span>
                            </div>
                        ))}

                        <div className={styles.totalRow}>
                            <span>Subtotal</span>
                            <strong>
                                ₹{Number(subtotal).toFixed(2)}
                            </strong>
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
