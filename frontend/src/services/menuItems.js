
import api from './api'

export async function getMenuItems() {
    const response = await api.get('/admin/menu-items')
    return response.data
}

export async function createMenuItem(itemData) {
    const response = await api.post('/admin/menu-items', itemData)
    return response.data
}

export async function updateMenuItem(itemId, itemData) {
    const response = await api.patch(
        `/admin/menu-items/${itemId}`,
        itemData
    )
    return response.data
}

export async function deleteMenuItem(itemId) {
    const response = await api.delete(`/admin/menu-items/${itemId}`)
    return response.data
}
