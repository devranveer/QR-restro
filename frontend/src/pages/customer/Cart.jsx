
import { useNavigate, useSearchParams } from 'react-router-dom'
import useCart from '../../hooks/useCart'
import styles from './Cart.module.css'

function Cart() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const publicCode = searchParams.get('table')

    const {
        cartItems,
        cartCount,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
    } = useCart()

    function goToMenu() {
        navigate(`/menu?table=${encodeURIComponent(publicCode || '')}`)
    }

    function goToCheckout() {
        navigate(`/checkout?table=${encodeURIComponent(publicCode)}`)
    }

    function increaseQuantity(item) {
        addToCart(item)
    }

    function decreaseQuantity(item) {
        updateQuantity(item.id, item.quantity - 1)
    }

    if (!publicCode) {
        return (
            <main className={styles.messagePage}>
                <h2>Invalid table session</h2>
                <p>Please scan your restaurant's table QR code again.</p>
            </main>
        )
    }

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <button
                    type="button"
                    className={styles.backButton}
                    onClick={goToMenu}
                >
                    ← Back to Menu
                </button>

                <h1>Your Cart</h1>
                <p>Review your selected items before ordering.</p>
            </header>

            {cartItems.length === 0 ? (
                <section className={styles.emptyCart}>
                    <div className={styles.emptyIcon}>🛒</div>
                    <h2>Your cart is empty</h2>
                    <p>Add some delicious food from our menu.</p>

                    <button type="button" onClick={goToMenu}>
                        Explore Menu
                    </button>
                </section>
            ) : (
                <div className={styles.cartLayout}>
                    <section className={styles.itemsSection}>
                        <div className={styles.sectionHeading}>
                            <h2>Cart Items</h2>
                            <span>{cartCount} items</span>
                        </div>

                        {cartItems.map((item) => (
                            <article
                                className={styles.cartItem}
                                key={item.id}
                            >
                                {item.image_url ? (
                                    <img
                                        src={item.image_url}
                                        alt={item.name}
                                        className={styles.itemImage}
                                    />
                                ) : (
                                    <div className={styles.imagePlaceholder}>
                                        🍽️
                                    </div>
                                )}

                                <div className={styles.itemInfo}>
                                    <h3>{item.name}</h3>

                                    <p>
                                        ₹{Number(item.price).toFixed(2)} each
                                    </p>

                                    <strong>
                                        ₹{(
                                            Number(item.price) * item.quantity
                                        ).toFixed(2)}
                                    </strong>
                                </div>

                                <div className={styles.itemActions}>
                                    <div className={styles.quantityControl}>
                                        <button
                                            type="button"
                                            onClick={() => decreaseQuantity(item)}
                                            aria-label={`Decrease ${item.name}`}
                                        >
                                            −
                                        </button>

                                        <span>{item.quantity}</span>

                                        <button
                                            type="button"
                                            onClick={() => increaseQuantity(item)}
                                            aria-label={`Increase ${item.name}`}
                                        >
                                            +
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        className={styles.removeButton}
                                        onClick={() => removeFromCart(item.id)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            </article>
                        ))}

                        <button
                            type="button"
                            className={styles.continueButton}
                            onClick={goToMenu}
                        >
                            + Add More Items
                        </button>
                    </section>

                    <aside className={styles.summary}>
                        <h2>Order Summary</h2>

                        <div className={styles.summaryRow}>
                            <span>Total Items</span>
                            <span>{cartCount}</span>
                        </div>

                        <div className={styles.summaryRow}>
                            <span>Subtotal</span>
                            <span>₹{Number(subtotal).toFixed(2)}</span>
                        </div>

                        <div className={styles.summaryTotal}>
                            <span>Total Amount</span>
                            <strong>₹{Number(subtotal).toFixed(2)}</strong>
                        </div>

                        <p className={styles.taxNote}>
                            Taxes and other charges, if applicable, will be
                            calculated at checkout.
                        </p>

                        <button
                            type="button"
                            className={styles.checkoutButton}
                            onClick={goToCheckout}
                            disabled={cartItems.length === 0}
                        >
                            Proceed to Checkout
                        </button>
                    </aside>
                </div>
            )}
        </main>
    )
}

export default Cart
