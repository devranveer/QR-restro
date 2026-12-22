
import { createContext, useState } from 'react'

export const CartContext = createContext(null)

export function CartProvider({ children }) {
    const [cartItems, setCartItems] = useState([])

    function addToCart(item) {
        setCartItems((currentItems) => {
            const existingItem = currentItems.find(
                (cartItem) => cartItem.id === item.id
            )

            if (existingItem) {
                return currentItems.map((cartItem) =>
                    cartItem.id === item.id
                        ? { ...cartItem, quantity: cartItem.quantity + 1 }
                        : cartItem
                )
            }

            return [...currentItems, { ...item, quantity: 1 }]
        })
    }

    function removeFromCart(itemId) {
        setCartItems((currentItems) =>
            currentItems.filter((item) => item.id !== itemId)
        )
    }

    function updateQuantity(itemId, quantity) {
        if (quantity <= 0) {
            removeFromCart(itemId)
            return
        }

        setCartItems((currentItems) =>
            currentItems.map((item) =>
                item.id === itemId
                    ? { ...item, quantity }
                    : item
            )
        )
    }

    function clearCart() {
        setCartItems([])
    }

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    )

    const subtotal = cartItems.reduce(
        (total, item) => total + Number(item.price) * item.quantity,
        0
    )

    const value = {
        cartItems,
        cartCount,
        subtotal,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
    }

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    )
}
