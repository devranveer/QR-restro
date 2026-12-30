import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    CheckCircle2,
    MapPin,
    Pencil,
    Plus,
    RefreshCw,
    Store,
    X,
} from 'lucide-react'

import useOutlet from '../../hooks/useOutlet'
import { createOutlet, updateOutlet } from '../../services/outlets'
import styles from './Outlets.module.css'

const EMPTY_FORM = {
    name: '',
    address: '',
    gstin: '',
    gst_percentage: '5',
    is_active: true,
}

function Outlets() {
    const navigate = useNavigate()
    const {
        outlets,
        selectedOutletId,
        loading,
        selectOutlet,
        refreshOutlets,
    } = useOutlet()

    const [showForm, setShowForm] = useState(false)
    const [editingOutlet, setEditingOutlet] = useState(null)
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const activeOutlets = outlets.filter((outlet) => outlet.is_active).length
    const totalTables = outlets.reduce(
        (total, outlet) => total + Number(outlet.table_count || 0),
        0
    )
    const totalOrders = outlets.reduce(
        (total, outlet) => total + Number(outlet.order_count || 0),
        0
    )

    function openCreateForm() {
        setEditingOutlet(null)
        setForm(EMPTY_FORM)
        setError('')
        setSuccess('')
        setShowForm(true)
    }

    function openEditForm(outlet) {
        setEditingOutlet(outlet)
        setForm({
            name: outlet.name || '',
            address: outlet.address || '',
            gstin: outlet.gstin || '',
            gst_percentage: String(outlet.gst_percentage ?? '0'),
            is_active: Boolean(outlet.is_active),
        })
        setError('')
        setSuccess('')
        setShowForm(true)
    }

    function closeForm() {
        setShowForm(false)
        setEditingOutlet(null)
        setForm(EMPTY_FORM)
    }

    function handleChange(event) {
        const { name, value, type, checked } = event.target

        setForm((previous) => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value,
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (form.name.trim().length < 2) {
            setError('Outlet name must contain at least 2 characters.')
            return
        }

        const gstPercentage = Number(form.gst_percentage)

        if (
            Number.isNaN(gstPercentage) ||
            gstPercentage < 0 ||
            gstPercentage > 100
        ) {
            setError('GST percentage must be between 0 and 100.')
            return
        }

        const payload = {
            name: form.name.trim(),
            address: form.address.trim() || null,
            gstin: form.gstin.trim().toUpperCase() || null,
            gst_percentage: gstPercentage,
            is_active: form.is_active,
        }

        try {
            setSaving(true)
            setError('')

            if (editingOutlet) {
                await updateOutlet(editingOutlet.id, payload)
                setSuccess('Outlet updated successfully.')
            } else {
                const created = await createOutlet(payload)
                setSuccess(`${created.name} was added successfully.`)
            }

            await refreshOutlets()
            closeForm()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to save this outlet. Please check the details.'
            )
        } finally {
            setSaving(false)
        }
    }

    function handleSwitch(outlet) {
        selectOutlet(outlet.id)
        navigate('/admin')
    }

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div>
                    <h2>Outlets</h2>
                    <p>
                        Manage every branch of your restaurant and switch
                        between them instantly.
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={styles.refreshButton}
                        onClick={refreshOutlets}
                        disabled={loading}
                        title="Refresh outlets"
                    >
                        <RefreshCw size={16} />
                    </button>

                    <button
                        type="button"
                        className={styles.addButton}
                        onClick={openCreateForm}
                    >
                        <Plus size={17} />
                        Add Outlet
                    </button>
                </div>
            </div>

            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <span>Total Outlets</span>
                    <strong>{outlets.length}</strong>
                </div>
                <div className={styles.statCard}>
                    <span>Active Outlets</span>
                    <strong>{activeOutlets}</strong>
                </div>
                <div className={styles.statCard}>
                    <span>Total Tables</span>
                    <strong>{totalTables}</strong>
                </div>
                <div className={styles.statCard}>
                    <span>Total Orders</span>
                    <strong>{totalOrders}</strong>
                </div>
            </div>

            {error && !showForm && (
                <div className={`${styles.alert} ${styles.error}`}>
                    {error}
                </div>
            )}

            {success && (
                <div className={`${styles.alert} ${styles.success}`}>
                    <CheckCircle2 size={17} />
                    {success}
                </div>
            )}

            {showForm && (
                <form
                    className={styles.formCard}
                    onSubmit={handleSubmit}
                >
                    <div className={styles.formHeader}>
                        <div>
                            <h3>
                                {editingOutlet
                                    ? 'Edit Outlet'
                                    : 'New Outlet'}
                            </h3>
                            <p>
                                {editingOutlet
                                    ? 'Update branch details and availability.'
                                    : 'Add a new branch to start taking QR orders.'}
                            </p>
                        </div>

                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={closeForm}
                            aria-label="Close form"
                        >
                            <X size={19} />
                        </button>
                    </div>

                    {error && (
                        <div className={`${styles.alert} ${styles.error}`}>
                            {error}
                        </div>
                    )}

                    <div className={styles.formGrid}>
                        <div className={styles.field}>
                            <label htmlFor="outlet-name">Outlet Name</label>
                            <input
                                id="outlet-name"
                                name="name"
                                type="text"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="e.g. Downtown Branch"
                                maxLength={150}
                                required
                            />
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="outlet-gst">
                                GST Percentage
                            </label>
                            <input
                                id="outlet-gst"
                                name="gst_percentage"
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={form.gst_percentage}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className={`${styles.field} ${styles.fullWidth}`}>
                            <label htmlFor="outlet-address">
                                Address
                            </label>
                            <textarea
                                id="outlet-address"
                                name="address"
                                rows={2}
                                value={form.address}
                                onChange={handleChange}
                                placeholder="Street, city, state and PIN code"
                                maxLength={500}
                            />
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="outlet-gstin">
                                GSTIN (Optional)
                            </label>
                            <input
                                id="outlet-gstin"
                                name="gstin"
                                type="text"
                                value={form.gstin}
                                onChange={handleChange}
                                placeholder="e.g. 22AAAAA0000A1Z5"
                                maxLength={15}
                            />
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="outlet-active">
                                Availability
                            </label>
                            <label
                                htmlFor="outlet-active"
                                className={styles.toggle}
                            >
                                <input
                                    id="outlet-active"
                                    name="is_active"
                                    type="checkbox"
                                    checked={form.is_active}
                                    onChange={handleChange}
                                />
                                <span>
                                    {form.is_active
                                        ? 'Outlet is accepting orders'
                                        : 'Outlet is paused'}
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className={styles.formActions}>
                        <button
                            type="button"
                            className={styles.cancelButton}
                            onClick={closeForm}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={styles.saveButton}
                            disabled={saving}
                        >
                            {saving
                                ? 'Saving...'
                                : editingOutlet
                                  ? 'Update Outlet'
                                  : 'Create Outlet'}
                        </button>
                    </div>
                </form>
            )}

            {loading && outlets.length === 0 ? (
                <div className={styles.message}>Loading outlets...</div>
            ) : outlets.length === 0 ? (
                <div className={styles.empty}>
                    <Store size={34} />
                    <h3>No outlets yet</h3>
                    <p>Add your first outlet to start managing it here.</p>
                    <button
                        type="button"
                        className={styles.addButton}
                        onClick={openCreateForm}
                    >
                        <Plus size={17} />
                        Add Outlet
                    </button>
                </div>
            ) : (
                <div className={styles.grid}>
                    {outlets.map((outlet) => {
                        const isSelected =
                            outlet.id === selectedOutletId

                        return (
                            <article
                                key={outlet.id}
                                className={`${styles.card} ${
                                    isSelected ? styles.selectedCard : ''
                                }`}
                            >
                                <div className={styles.cardTop}>
                                    <div className={styles.outletIcon}>
                                        <Store size={21} />
                                    </div>

                                    <span
                                        className={`${styles.badge} ${
                                            outlet.is_active
                                                ? styles.activeBadge
                                                : styles.pausedBadge
                                        }`}
                                    >
                                        {outlet.is_active
                                            ? 'Active'
                                            : 'Paused'}
                                    </span>
                                </div>

                                <div className={styles.cardBody}>
                                    <h3>{outlet.name}</h3>

                                    <p className={styles.address}>
                                        <MapPin size={15} />
                                        {outlet.address ||
                                            'Address not added'}
                                    </p>

                                    <div className={styles.metaRow}>
                                        <div>
                                            <span>GST</span>
                                            <strong>
                                                {outlet.gst_percentage}%
                                            </strong>
                                        </div>
                                        <div>
                                            <span>Tables</span>
                                            <strong>
                                                {outlet.table_count ?? 0}
                                            </strong>
                                        </div>
                                        <div>
                                            <span>Orders</span>
                                            <strong>
                                                {outlet.order_count ?? 0}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.cardActions}>
                                    {isSelected ? (
                                        <span className={styles.currentTag}>
                                            <CheckCircle2 size={15} />
                                            Current outlet
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            className={styles.switchButton}
                                            onClick={() =>
                                                handleSwitch(outlet)
                                            }
                                        >
                                            Switch to outlet
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        className={styles.editButton}
                                        onClick={() =>
                                            openEditForm(outlet)
                                        }
                                        aria-label={`Edit ${outlet.name}`}
                                    >
                                        <Pencil size={15} />
                                    </button>
                                </div>
                            </article>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default Outlets
