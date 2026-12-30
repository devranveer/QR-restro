
import { useContext } from 'react'

import { AuthContext } from '../context/authContextObject'

// Custom hook to access authentication data and functions
// from any component inside AuthProvider.
function useAuth() {
    const context = useContext(AuthContext)

    // Prevent using this hook outside AuthProvider.
    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider')
    }

    return context
}

export default useAuth
