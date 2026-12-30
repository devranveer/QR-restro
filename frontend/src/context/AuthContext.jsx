
import { useEffect, useState } from 'react'
import {
    loginAdmin,
    logoutAdmin,
    getCurrentAdmin,
} from '../services/auth'
import { AuthContext } from './authContextObject'

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function checkAuth() {
            try {
                const admin = await getCurrentAdmin()
                setUser(admin)
            } catch {
                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        checkAuth()
    }, [])

    async function login(email, password) {
        const response = await loginAdmin(email, password)
        setUser({
            authenticated: true,
            email: response.email,
            role: 'OWNER',
        })
        return response
    }

    async function logout() {
        try {
            await logoutAdmin()
        } finally {
            // Clear local auth state even if the logout request fails,
            // so the user is never stuck on an admin screen.
            setUser(null)
        }
    }

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}
