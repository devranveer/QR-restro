
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'

import './index.css'

// Get the root HTML element where React will render the application.
createRoot(document.getElementById('root')).render(
    <StrictMode>
        {/* Makes authentication state available throughout the application. */}
        <AuthProvider>
            <App />
        </AuthProvider>
    </StrictMode>,
)
