
import axios from 'axios'

export const OUTLET_STORAGE_KEY = 'qr_restro_outlet_id'

const OUTLET_ID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidOutletId(value) {
    return OUTLET_ID_PATTERN.test(String(value || ''))
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001',
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Attach the currently selected outlet to admin requests only.
api.interceptors.request.use((config) => {
    const outletId = localStorage.getItem(OUTLET_STORAGE_KEY)

    if (outletId && !isValidOutletId(outletId)) {
        // Remove stale values left by older versions (for example "1").
        localStorage.removeItem(OUTLET_STORAGE_KEY)
        return config
    }

    const isAdminRequest = /^\/admin(\/|$)/.test(config.url || '')

    if (outletId && isAdminRequest) {
        config.headers = config.headers || {}
        config.headers['X-Outlet-ID'] = outletId
    }

    return config
})

export default api
