
import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import styles from './Tables.module.css'

import {
    getTables,
    createTable,
    updateTable,
    deleteTable,
} from '../../services/tables'

function Tables() {
    const [tables, setTables] = useState([])
    const [tableCount, setTableCount] = useState(5)

    const [showForm, setShowForm] = useState(false)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Fetch tables from backend.
    async function fetchTables() {
        try {
            setLoading(true)
            setError('')

            const data = await getTables()
            setTables(data)
        } catch (err) {
            console.error('Failed to fetch tables:', err)
            setError(
                err.response?.data?.detail ||
                'Unable to load restaurant tables.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchTables()
    }, [])

    // Generate customer menu URL.
    function getMenuURL(table) {
        return `${window.location.origin}/menu?table=${encodeURIComponent(table.public_code)}`
    }

    // Copy customer menu URL.
    async function handleCopyURL(table) {
        try {
            await navigator.clipboard.writeText(getMenuURL(table))
            setSuccess(`Menu URL for ${table.table_name} copied!`)
            setError('')
        } catch (err) {
            console.error('Failed to copy URL:', err)
            setError('Unable to copy URL. Please copy it manually.')
        }
    }

    // Open customer menu.
    function handleOpenMenu(table) {
        window.open(getMenuURL(table), '_blank', 'noopener,noreferrer')
    }

    // Download QR code.
    function handleDownloadQR(table) {
        const qrElement = document.getElementById(`qr-${table.id}`)
        const svg = qrElement?.querySelector('svg')

        if (!svg) {
            setError('QR code not found.')
            return
        }

        const serializer = new XMLSerializer()
        const svgBlob = new Blob(
            [serializer.serializeToString(svg)],
            { type: 'image/svg+xml;charset=utf-8' }
        )

        const url = URL.createObjectURL(svgBlob)
        const link = document.createElement('a')

        link.href = url
        link.download = `${table.table_name}-QR.svg`

        document.body.appendChild(link)
        link.click()
        link.remove()

        URL.revokeObjectURL(url)
    }

    // Generate multiple tables.
    async function handleGenerateTables(event) {
        event.preventDefault()

        const count = Number(tableCount)

        if (!Number.isInteger(count) || count < 1 || count > 100) {
            setError('Enter a number between 1 and 100.')
            return
        }

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const usedNumbers = new Set(
                tables
                    .map((table) => {
                        const match = table.table_name.match(/^Table (\d+)$/i)
                        return match ? Number(match[1]) : null
                    })
                    .filter((number) => number !== null)
            )

            let nextNumber = 1
            let createdCount = 0

            for (let i = 0; i < count; i++) {
                while (usedNumbers.has(nextNumber)) {
                    nextNumber++
                }

                const tableName = `Table ${nextNumber}`

                await createTable({
                    table_name: tableName,
                })

                usedNumbers.add(nextNumber)
                nextNumber++
                createdCount++
            }

            await fetchTables()

            setShowForm(false)
            setSuccess(`${createdCount} table(s) generated successfully.`)
        } catch (err) {
            console.error('Failed to generate tables:', err)

            await fetchTables()

            setError(
                err.response?.data?.detail ||
                'Some tables could not be generated. Please check the table list.'
            )
        } finally {
            setSaving(false)
        }
    }

    // Delete table.
    async function handleDeleteTable(tableId) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this table?'
        )

        if (!confirmed) return

        try {
            setError('')
            setSuccess('')

            await deleteTable(tableId)

            setTables((previous) =>
                previous.filter((table) => table.id !== tableId)
            )

            setSuccess('Table deleted successfully.')
        } catch (err) {
            console.error('Failed to delete table:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to delete table.'
            )
        }
    }

    // Activate or deactivate table.
    async function handleStatusChange(table) {
        try {
            setError('')
            setSuccess('')

            const updatedTable = await updateTable(table.id, {
                is_active: !table.is_active,
            })

            setTables((previous) =>
                previous.map((item) =>
                    item.id === table.id ? updatedTable : item
                )
            )

            setSuccess('Table status updated successfully.')
        } catch (err) {
            console.error('Failed to update table:', err)

            setError(
                err.response?.data?.detail ||
                'Unable to update table status.'
            )
        }
    }

    const activeTables = tables.filter(
        (table) => table.is_active
    ).length

    const inactiveTables = tables.length - activeTables

    return (
        <section className={styles.content}>

            {/* Page Header */}
            <div className={styles.pageHeader}>
                <div>
                    <h2>Tables & QR Codes</h2>
                    <p>
                        Manage your restaurant tables and their QR codes.
                    </p>
                </div>

                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => {
                        setShowForm(!showForm)
                        setError('')
                        setSuccess('')
                    }}
                >
                    {showForm ? 'Cancel' : '+ Generate Tables'}
                </button>
            </div>

            {/* Statistics */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span>Total Tables</span>
                    <h3>{tables.length}</h3>
                </div>

                <div className={styles.statCard}>
                    <span>Active Tables</span>
                    <h3>{activeTables}</h3>
                </div>

                <div className={styles.statCard}>
                    <span>Inactive Tables</span>
                    <h3>{inactiveTables}</h3>
                </div>
            </div>

            {/* Messages */}
            {error && (
                <div role="alert" className={styles.errorMessage}>
                    {error}
                </div>
            )}

            {success && (
                <div className={styles.successMessage}>
                    {success}
                </div>
            )}

            {/* Generate Tables Form */}
            {showForm && (
                <form
                    className={styles.addForm}
                    onSubmit={handleGenerateTables}
                >
                    <h3>Generate Restaurant Tables</h3>

                    <p>
                        Enter how many new tables you want to create.
                        Each table will automatically get a unique QR code.
                    </p>

                    <div className={styles.formFields}>
                        <input
                            type="number"
                            min="1"
                            max="100"
                            value={tableCount}
                            onChange={(event) =>
                                setTableCount(event.target.value)
                            }
                            placeholder="Enter number of tables"
                            required
                        />

                        <button
                            type="submit"
                            className={styles.addButton}
                            disabled={saving}
                        >
                            {saving ? 'Generating...' : 'Generate Tables'}
                        </button>
                    </div>

                    <small>
                        You can generate between 1 and 100 tables at a time.
                    </small>
                </form>
            )}

            {/* All Tables */}
            <div className={styles.tableSection}>
                <div className={styles.sectionHeader}>
                    <div>
                        <h3>All Restaurant Tables</h3>
                        <p>
                            Manage table availability and QR codes.
                        </p>
                    </div>
                </div>

                {loading ? (
                    <p className={styles.emptyMessage}>
                        Loading tables...
                    </p>
                ) : tables.length > 0 ? (
                    <div className={styles.tableGrid}>
                        {tables.map((table) => (
                            <div
                                className={styles.tableCard}
                                key={table.id}
                            >
                                {/* Table Name and Status */}
                                <div className={styles.cardTop}>
                                    <h3>{table.table_name}</h3>

                                    <span
                                        className={
                                            table.is_active
                                                ? styles.available
                                                : styles.occupied
                                        }
                                    >
                                        {table.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </div>

                                {/* QR Code and Menu URL */}
                                <div
                                    className={styles.qrContainer}
                                    id={`qr-${table.id}`}
                                >
                                    <QRCodeSVG
                                        value={getMenuURL(table)}
                                        size={130}
                                        level="H"
                                        includeMargin
                                    />

                                    <small>
                                        {table.table_name} QR Code
                                    </small>

                                    <input
                                        type="text"
                                        readOnly
                                        value={getMenuURL(table)}
                                        onFocus={(event) =>
                                            event.target.select()
                                        }
                                        aria-label={`${table.table_name} customer menu URL`}
                                        style={{
                                            width: '100%',
                                            marginTop: '10px',
                                            padding: '8px',
                                            boxSizing: 'border-box',
                                            fontSize: '11px',
                                            border: '1px solid #e9e9e1',
                                            borderRadius: '6px',
                                            background: '#fffefa',
                                        }}
                                    />

                                    <button
                                        type="button"
                                        className={styles.statusButton}
                                        onClick={() => handleDownloadQR(table)}
                                    >
                                        Download QR
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.statusButton}
                                        onClick={() => handleCopyURL(table)}
                                    >
                                        Copy Menu URL
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.statusButton}
                                        onClick={() => handleOpenMenu(table)}
                                    >
                                        Open Customer Menu
                                    </button>
                                </div>

                                {/* Table Actions */}
                                <div className={styles.cardActions}>
                                    <button
                                        type="button"
                                        className={styles.statusButton}
                                        onClick={() =>
                                            handleStatusChange(table)
                                        }
                                    >
                                        {table.is_active
                                            ? 'Deactivate'
                                            : 'Activate'}
                                    </button>

                                    <button
                                        type="button"
                                        className={styles.deleteButton}
                                        onClick={() =>
                                            handleDeleteTable(table.id)
                                        }
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className={styles.emptyMessage}>
                        No tables found. Generate your first tables.
                    </p>
                )}
            </div>
        </section>
    )
}

export default Tables
