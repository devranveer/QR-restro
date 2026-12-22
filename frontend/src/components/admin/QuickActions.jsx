
import {
    PlusCircle,
    ClipboardList,
    QrCode,
    Grid2X2,
} from 'lucide-react'

import styles from './QuickActions.module.css'

// Available shortcuts in the admin dashboard.
const actions = [
    {
        id: 1,
        title: 'Add Menu Item',
        description: 'Create a new food item',
        icon: PlusCircle,
    },
    {
        id: 2,
        title: 'Manage Orders',
        description: 'View and update orders',
        icon: ClipboardList,
    },
    {
        id: 3,
        title: 'Generate QR Code',
        description: 'Create table QR codes',
        icon: QrCode,
    },
    {
        id: 4,
        title: 'Manage Tables',
        description: 'View restaurant tables',
        icon: Grid2X2,
    },
]

// Displays quick navigation shortcuts.
function QuickActions() {
    return (
        <div className={styles.actionsCard}>
            <div className={styles.actionsHeader}>
                <div>
                    <h2>Quick Actions</h2>
                    <p>Frequently used restaurant tools.</p>
                </div>
            </div>

            <div className={styles.actionsGrid}>
                {actions.map((action) => {
                    const Icon = action.icon

                    return (
                        <button
                            type="button"
                            className={styles.actionButton}
                            key={action.id}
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
