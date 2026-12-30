
import { useNavigate } from 'react-router-dom'

import {
    PlusCircle,
    ClipboardList,
    QrCode,
    Grid2X2,
    ChefHat,
    Store,
} from 'lucide-react'

import styles from './QuickActions.module.css'

const actions = [
    {
        id: 1,
        title: 'Kitchen Dashboard',
        description: 'Manage live kitchen orders',
        icon: ChefHat,
        path: '/admin/kitchen',
    },
    {
        id: 2,
        title: 'Manage Outlets',
        description: 'Add or switch restaurant outlets',
        icon: Store,
        path: '/admin/outlets',
    },
    {
        id: 3,
        title: 'Manage Orders',
        description: 'View and update orders',
        icon: ClipboardList,
        path: '/admin/orders',
    },
    {
        id: 4,
        title: 'Generate QR Code',
        description: 'Create table QR codes',
        icon: QrCode,
        path: '/admin/tables',
    },
    {
        id: 5,
        title: 'Add Menu Item',
        description: 'Create a new food item',
        icon: PlusCircle,
        path: '/admin/menu',
    },
    {
        id: 6,
        title: 'Manage Tables',
        description: 'View restaurant tables',
        icon: Grid2X2,
        path: '/admin/tables',
    },
]

function QuickActions() {
    const navigate = useNavigate()

    return (
        <div className={styles.actionsCard}>
            <div className={styles.actionsHeader}>
                <div>
                    <h2>Quick Actions</h2>
                    <p>Frequently used restaurant tools.</p>
                </div>
            </div>

            <div className={styles.actionsGrid}>
                {actions.map(action => {
                    const Icon = action.icon

                    return (
                        <button
                            type="button"
                            className={styles.actionButton}
                            key={action.id}
                            onClick={() => navigate(action.path)}
                        >
                            <div className={styles.actionIcon}>
                                <Icon size={21} strokeWidth={1.8} />
                            </div>

                            <div className={styles.actionInfo}>
                                <h3>{action.title}</h3>
                                <p>{action.description}</p>
                            </div>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

export default QuickActions
