
import api from './api'

export async function loginAdmin(email, password) {
    const response = await api.post('/auth/login', {
        email,
        password,
    })

    return response.data
}

export async function logoutAdmin() {
    const response = await api.post('/auth/logout')
    return response.data
}

export async function getCurrentAdmin() {
    const response = await api.get('/auth/me')
    return response.data
}
