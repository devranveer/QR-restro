
import api from './api'

// Fetch order details using the unique tracking token.
export async function getTrackedOrder(publicToken) {
    const response = await api.get(
        `/public/orders/track/${encodeURIComponent(publicToken)}`
    )

    return response.data
}
