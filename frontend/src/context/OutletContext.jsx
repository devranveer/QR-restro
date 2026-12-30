import { useCallback, useEffect, useState } from 'react'

import useAuth from '../hooks/useAuth'
import { getOutlets } from '../services/outlets'
import { OUTLET_STORAGE_KEY, isValidOutletId } from '../services/api'
import { OutletContext } from './outletContextObject'

export function OutletProvider({ children }) {
    const { isAuthenticated } = useAuth()

    const [outlets, setOutlets] = useState([])
    const [selectedOutletId, setSelectedOutletId] = useState(() => {
        const savedOutletId = localStorage.getItem(OUTLET_STORAGE_KEY)

        if (!savedOutletId) return ''

        if (!isValidOutletId(savedOutletId)) {
            localStorage.removeItem(OUTLET_STORAGE_KEY)
            return ''
        }

        return savedOutletId
    })
    const [loading, setLoading] = useState(false)

    const refreshOutlets = useCallback(async () => {
        if (!isAuthenticated) return []

        setLoading(true)

        try {
            const data = await getOutlets()
            const list = Array.isArray(data) ? data : []
            setOutlets(list)

            setSelectedOutletId((currentId) => {
                const stillExists = list.some(
                    (outlet) => outlet.id === currentId
                )

                if (stillExists) return currentId

                const fallback = list[0]?.id || ''
                if (fallback) {
                    localStorage.setItem(OUTLET_STORAGE_KEY, fallback)
                } else {
                    localStorage.removeItem(OUTLET_STORAGE_KEY)
                }
                return fallback
            })

            return list
        } catch (error) {
            console.error('Failed to load outlets:', error)
            return []
        } finally {
            setLoading(false)
        }
    }, [isAuthenticated])

    useEffect(() => {
        if (!isAuthenticated) return

        let active = true

        getOutlets()
            .then((data) => {
                if (!active) return
                const list = Array.isArray(data) ? data : []
                setOutlets(list)

                setSelectedOutletId((currentId) => {
                    const stillExists = list.some(
                        (outlet) => outlet.id === currentId
                    )
                    if (stillExists) return currentId

                    const fallback = list[0]?.id || ''
                    if (fallback) {
                        localStorage.setItem(OUTLET_STORAGE_KEY, fallback)
                    } else {
                        localStorage.removeItem(OUTLET_STORAGE_KEY)
                    }
                    return fallback
                })
            })
            .catch((error) => {
                console.error('Failed to load outlets:', error)
            })

        return () => {
            active = false
        }
    }, [isAuthenticated])

    function selectOutlet(outletId) {
        setSelectedOutletId(outletId)
        localStorage.setItem(OUTLET_STORAGE_KEY, outletId)
    }

    const selectedOutlet =
        outlets.find((outlet) => outlet.id === selectedOutletId) ||
        outlets[0] ||
        null

    const value = {
        outlets,
        selectedOutletId: selectedOutlet?.id || '',
        selectedOutlet,
        loading,
        selectOutlet,
        refreshOutlets,
    }

    return (
        <OutletContext.Provider value={value}>
            {children}
        </OutletContext.Provider>
    )
}
