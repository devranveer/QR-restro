import api from './api'

export async function getRestaurantSettings() {
    const response = await api.get('/admin/restaurant')
    return response.data
}

export async function updateRestaurantSettings(restaurantData) {
    const response = await api.patch('/admin/restaurant', restaurantData)
    return response.data
}
