import api from './api'

export async function getPublicMenu(publicCode) {
    const response = await api.get(
        `/public/t/${encodeURIComponent(publicCode)}`
    )

    return response.data
}