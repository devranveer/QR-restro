import { useEffect, useState } from 'react'
import { Building2, Percent, Save, ShieldCheck } from 'lucide-react'

import {
    getRestaurantSettings,
    updateRestaurantSettings,
} from '../../services/restaurant'

import styles from './RestaurantSettings.module.css'

const EMPTY_FORM = {
    name: '',
    address: '',
    gstin: '',
    gst_percentage: '0',
    is_active: true,
}

function RestaurantSettings() {
    const [form, setForm] = useState(EMPTY_FORM)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    useEffect(() => {
        let active = true

        getRestaurantSettings()
            .then((restaurant) => {
                if (!active) return

                setForm({
                    name: restaurant.name || '',
                    address: restaurant.address || '',
                    gstin: restaurant.gstin || '',
                    gst_percentage: String(
                        restaurant.gst_percentage ?? '0'
                    ),
                    is_active: Boolean(restaurant.is_active),
                })
                setLoading(false)
            })
            .catch((err) => {
                if (!active) return

                setError(
                    err.response?.data?.detail ||
                    'Unable to load restaurant settings.'
                )
                setLoading(false)
            })

        return () => {
            active = false
        }
    }, [])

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
            setError('Restaurant name must contain at least 2 characters.')
            setSuccess('')
            return
        }

        const gstPercentage = Number(form.gst_percentage)

        if (
            Number.isNaN(gstPercentage) ||
            gstPercentage < 0 ||
            gstPercentage > 100
        ) {
            setError('GST percentage must be between 0 and 100.')
            setSuccess('')
            return
        }

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const updated = await updateRestaurantSettings({
                name: form.name.trim(),
                address: form.address.trim() || null,
                gstin: form.gstin.trim().toUpperCase() || null,
                gst_percentage: gstPercentage,
                is_active: form.is_active,
            })

            setForm({
                name: updated.name || '',
                address: updated.address || '',
                gstin: updated.gstin || '',
                gst_percentage: String(updated.gst_percentage ?? '0'),
                is_active: Boolean(updated.is_active),
            })
            setSuccess('Restaurant settings saved successfully.')
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to save restaurant settings.'
            )
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className={styles.page}>
                <div className={styles.message}>Loading settings...</div>
            </div>
        )
    }

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h2>Outlet Settings</h2>
                    <p>
                        Manage the selected outlet's profile, GST details
                        and ordering availability.
                    </p>
                </div>
            </div>

            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div className={styles.iconBox}>
                        <Building2 size={20} />
                    </div>
                    <div>
                        <span>Outlet</span>
                        <strong>{form.name || 'Not set'}</strong>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={styles.iconBox}>
                        <Percent size={20} />
                    </div>
                    <div>
                        <span>GST Rate</span>
                        <strong>{form.gst_percentage || '0'}%</strong>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={styles.iconBox}>
                        <ShieldCheck size={20} />
                    </div>
                    <div>
                        <span>Ordering Status</span>
                        <strong>
                            {form.is_active ? 'Accepting Orders' : 'Paused'}
                        </strong>
                    </div>
                </div>
            </div>

            <form className={styles.formCard} onSubmit={handleSubmit}>
                <div className={styles.formHeader}>
                    <h3>Outlet Information</h3>
                    <p>
                        These details appear on the customer menu and
                        generated invoices for this outlet.
                    </p>
                </div>

                {error && (
                    <div className={`${styles.alert} ${styles.error}`}>
                        {error}
                    </div>
                )}

                {success && (
                    <div className={`${styles.alert} ${styles.success}`}>
                        {success}
                    </div>
                )}

                <div className={styles.formGrid}>
                    <div className={styles.field}>
                        <label htmlFor="restaurant-name">
                            Outlet Name
                        </label>
                        <input
                            id="restaurant-name"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={handleChange}
                            maxLength={150}
                            required
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="restaurant-gstin">
                            GSTIN (Optional)
                        </label>
                        <input
                            id="restaurant-gstin"
                            name="gstin"
                            type="text"
                            value={form.gstin}
                            onChange={handleChange}
                            maxLength={15}
                            placeholder="e.g. 22AAAAA0000A1Z5"
                        />
                        <small>
                            15-character GST identification number.
                        </small>
                    </div>

                    <div className={`${styles.field} ${styles.fullWidth}`}>
                        <label htmlFor="restaurant-address">Address</label>
                        <textarea
                            id="restaurant-address"
                            name="address"
                            value={form.address}
                            onChange={handleChange}
                            rows={3}
                            maxLength={500}
                            placeholder="Street, city, state and PIN code"
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="restaurant-gst">
                            GST Percentage
                        </label>
                        <input
                            id="restaurant-gst"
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

                    <div className={styles.field}>
                        <label htmlFor="restaurant-active">
                            Ordering Availability
                        </label>
                        <label
                            htmlFor="restaurant-active"
                            className={styles.toggle}
                        >
                            <input
                                id="restaurant-active"
                                name="is_active"
                                type="checkbox"
                                checked={form.is_active}
                                onChange={handleChange}
                            />
                            <span>
                                {form.is_active
                                    ? 'Outlet is accepting orders'
                                    : 'Outlet ordering is paused'}
                            </span>
                        </label>
                        <small>
                            When paused, this outlet's QR menus are
                            unavailable.
                        </small>
                    </div>
                </div>

                <div className={styles.actions}>
                    <button
                        type="submit"
                        className={styles.saveButton}
                        disabled={saving}
                    >
                        <Save size={17} />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    )
}

export default RestaurantSettings
