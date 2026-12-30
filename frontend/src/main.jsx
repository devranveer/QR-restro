
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { OutletProvider } from './context/OutletContext'
import { CartProvider } from './context/CartContext'

import './index.css'

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <AuthProvider>
            <OutletProvider>
                <CartProvider>
                    <App />
                </CartProvider>
            </OutletProvider>
        </AuthProvider>
    </StrictMode>,
)
