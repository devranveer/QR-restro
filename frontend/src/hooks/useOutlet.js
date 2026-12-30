import { useContext } from 'react'

import { OutletContext } from '../context/outletContextObject'

function useOutlet() {
    const context = useContext(OutletContext)

    if (!context) {
        throw new Error('useOutlet must be used inside OutletProvider')
    }

    return context
}

export default useOutlet
