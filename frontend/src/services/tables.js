
import api from './api'

// Fetch all restaurant tables.
export async function getTables() {
    const response = await api.get('/admin/tables')
    return response.data
}

// Create a new restaurant table.
export async function createTable(tableData) {
    const response = await api.post('/admin/tables', tableData)
    return response.data
}

// Update table details or active status.
export async function updateTable(tableId, tableData) {
    const response = await api.patch(
        `/admin/tables/${tableId}`,
        tableData
    )
    return response.data
}

// Delete a restaurant table.
export async function deleteTable(tableId) {
    const response = await api.delete(`/admin/tables/${tableId}`)
    return response.data
}
