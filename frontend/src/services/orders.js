
import api from './api'

export async function getOrders() {
    const response = await api.get('/admin/orders')
    return response.data
}

export async function updateOrderStatus(orderId, status) {
    const response = await api.patch(
        `/admin/orders/${orderId}/status`,
        { status }
    )

    return response.data
}
