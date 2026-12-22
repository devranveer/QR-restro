
import api from './api'

export async function placeOrder(orderData) {
    const response = await api.post('/public/orders', orderData)
    return response.data
}
