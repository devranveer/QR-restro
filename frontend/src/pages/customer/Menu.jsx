
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useCart from '../../hooks/useCart'
import { getPublicMenu } from '../../services/publicMenu'
import styles from './Menu.module.css'

function Menu() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const publicCode = searchParams.get('table')

    const {
        addToCart,
        updateQuantity,
        cartItems,
        cartCount,
        subtotal,
    } = useCart()

    const [menu, setMenu] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activeCategory, setActiveCategory] = useState('all')

    useEffect(() => {
        async function fetchMenu() {
            if (!publicCode) {
                setError(
                    'Invalid QR code. Please scan the restaurant table QR code.'
                )
                setLoading(false)
                return
            }

            try {
                setLoading(true)
                setError('')

                const data = await getPublicMenu(publicCode)
                setMenu(data)
            } catch (err) {
                setError(
                    err.response?.data?.detail ||
                    'Unable to load the menu. Please try again.'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchMenu()
    }, [publicCode])

    function getItemQuantity(itemId) {
        const item = cartItems.find(
            cartItem => cartItem.id === itemId
        )

        return item ? item.quantity : 0
    }

    function increaseQuantity(item) {
        addToCart(item)
    }

    function decreaseQuantity(itemId) {
        const quantity = getItemQuantity(itemId)
        updateQuantity(itemId, quantity - 1)
    }

    function openCart() {
        navigate(`/cart?table=${encodeURIComponent(publicCode)}`)
    }

    if (loading) {
        return (
            <main className={styles.messagePage}>
                <p>Loading restaurant menu...</p>
            </main>
        )
    }

    if (error || !menu) {
        return (
            <main className={styles.messagePage}>
                <h2>Menu unavailable</h2>
                <p>{error || 'Something went wrong.'}</p>
            </main>
        )
    }

    const categories = menu.categories || []

    const allItems = categories.flatMap(category => [
        ...(category.items || []),
        ...(category.subcategories || []).flatMap(
            subcategory => subcategory.items || []
        ),
    ])

    const visibleCategories = activeCategory === 'all'
        ? categories
        : categories.filter(
            category => category.id === activeCategory
        )

    function renderItem(item) {
        const quantity = getItemQuantity(item.id)

        return (
            <article className={styles.menuItem} key={item.id}>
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
                    <div className={styles.itemHeading}>
                        <span
                            className={
                                item.is_veg
                                    ? styles.vegIcon
                                    : styles.nonVegIcon
                            }
                        >
                            ●
                        </span>

                        <h3>{item.name}</h3>
                    </div>

                    {item.description && (
                        <p>{item.description}</p>
                    )}

                    <strong>
                        ₹{Number(item.price).toFixed(2)}
                    </strong>
                </div>

                <div className={styles.addArea}>
                    {quantity === 0 ? (
                        <button
                            type="button"
                            className={styles.addButton}
                            onClick={() => increaseQuantity(item)}
                        >
                            ADD
                        </button>
                    ) : (
                        <div className={styles.quantityControl}>
                            <button
                                type="button"
                                className={styles.quantityButton}
                                onClick={() => decreaseQuantity(item.id)}
                                aria-label={`Decrease ${item.name} quantity`}
                            >
                                −
                            </button>

                            <span className={styles.quantityValue}>
                                {quantity}
                            </span>

                            <button
                                type="button"
                                className={styles.quantityButton}
                                onClick={() => increaseQuantity(item)}
                                aria-label={`Increase ${item.name} quantity`}
                            >
                                +
                            </button>
                        </div>
                    )}
                </div>
            </article>
        )
    }

    return (
        <main className={styles.page}>
            <header className={styles.restaurantHeader}>
                <div>
                    <p className={styles.eyebrow}>WELCOME TO</p>

                    <h1>{menu.restaurant.name}</h1>

                    {menu.restaurant.address && (
                        <p>{menu.restaurant.address}</p>
                    )}

                    <span className={styles.tableLabel}>
                        Table: {menu.table.table_name}
                    </span>
                </div>

                <div className={styles.cartSummary}>
                    <span>🛒 {cartCount} items</span>

                    <strong>₹{subtotal.toFixed(2)}</strong>

                    <button
                        type="button"
                        onClick={openCart}
                        disabled={cartCount === 0}
                    >
                        View Cart →
                    </button>
                </div>
            </header>

            <section className={styles.menuSection}>
                <div className={styles.sectionHeading}>
                    <div>
                        <h2>Our Menu</h2>
                        <p>Choose your favourite dishes.</p>
                    </div>

                    <span>{allItems.length} items available</span>
                </div>

                <nav className={styles.categoryNav}>
                    <button
                        className={
                            activeCategory === 'all'
                                ? styles.activeCategory
                                : ''
                        }
                        onClick={() => setActiveCategory('all')}
                    >
                        All
                    </button>

                    {categories.map(category => (
                        <button
                            key={category.id}
                            className={
                                activeCategory === category.id
                                    ? styles.activeCategory
                                    : ''
                            }
                            onClick={() => setActiveCategory(category.id)}
                        >
                            {category.name}
                        </button>
                    ))}
                </nav>

                {visibleCategories.length === 0 && (
                    <p className={styles.emptyMessage}>
                        No categories available.
                    </p>
                )}

                {visibleCategories.map(category => (
                    <section
                        className={styles.categorySection}
                        key={category.id}
                    >
                        <h2>{category.name}</h2>

                        {category.description && (
                            <p className={styles.categoryDescription}>
                                {category.description}
                            </p>
                        )}

                        <div className={styles.itemsGrid}>
                            {(category.items || []).map(renderItem)}
                        </div>

                        {(category.subcategories || []).map(subcategory => (
                            <div
                                className={styles.subcategory}
                                key={subcategory.id}
                            >
                                <h3>{subcategory.name}</h3>

                                {subcategory.description && (
                                    <p className={styles.categoryDescription}>
                                        {subcategory.description}
                                    </p>
                                )}

                                <div className={styles.itemsGrid}>
                                    {(subcategory.items || []).map(renderItem)}
                                </div>
                            </div>
                        ))}
                    </section>
                ))}
            </section>
        </main>
    )
}

export default Menu
