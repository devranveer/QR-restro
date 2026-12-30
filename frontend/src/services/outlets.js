import api from './api'

export async function getOutlets() {
    const response = await api.get('/admin/outlets')
    return response.data
}

export async function createOutlet(outletData) {
    const response = await api.post('/admin/outlets', outletData)
    return response.data
}

export async function updateOutlet(outletId, outletData) {
    const response = await api.patch(
        `/admin/outlets/${outletId}`,
        outletData
    )
    return response.data
}
