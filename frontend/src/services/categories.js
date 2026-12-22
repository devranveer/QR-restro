
import api from './api'

export async function getCategories() {
    const response = await api.get('/admin/categories')
    return response.data
}

export async function createCategory(categoryData) {
    const response = await api.post('/admin/categories', categoryData)
    return response.data
}

export async function updateCategory(categoryId, categoryData) {
    const response = await api.patch(
        `/admin/categories/${categoryId}`,
        categoryData
    )
    return response.data
}

export async function deleteCategory(categoryId) {
    const response = await api.delete(
        `/admin/categories/${categoryId}`
    )
    return response.data
}
