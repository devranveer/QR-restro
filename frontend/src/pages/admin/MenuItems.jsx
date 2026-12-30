
import { useEffect, useState } from 'react'
import styles from './MenuItems.module.css'

import {
    getMenuItems,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
} from '../../services/menuItems'

import { getCategories } from '../../services/categories'

function MenuItems() {
    const [items, setItems] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState('ALL')

    const [showForm, setShowForm] = useState(false)
    const [editingItem, setEditingItem] = useState(null)

    const initialForm = {
        name: '',
        description: '',
        category_id: '',
        price: '',
        image_url: '',
        is_veg: true,
        is_available: true,
    }

    const [form, setForm] = useState(initialForm)

    async function loadData() {
        try {
            setLoading(true)
            setError('')

            const [itemsData, categoriesData] = await Promise.all([
                getMenuItems(),
                getCategories(),
            ])

            setItems(itemsData)
            setCategories(categoriesData)
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to load menu items.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        let active = true

        Promise.all([getMenuItems(), getCategories()])
            .then(([itemsData, categoriesData]) => {
                if (!active) return
                setItems(itemsData)
                setCategories(categoriesData)
            })
            .catch((err) => {
                if (active) {
                    setError(
                        err.response?.data?.detail ||
                        'Unable to load menu items.'
                    )
                }
            })
            .finally(() => {
                if (active) setLoading(false)
            })

        return () => {
            active = false
        }
    }, [])

    function openCreateForm() {
        setEditingItem(null)
        setForm(initialForm)
        setShowForm(true)
    }

    function openEditForm(item) {
        setEditingItem(item)

        setForm({
            name: item.name,
            description: item.description || '',
            category_id: item.category_id,
            price: item.price,
            image_url: item.image_url || '',
            is_veg: item.is_veg,
            is_available: item.is_available,
        })

        setShowForm(true)
    }

    function closeForm() {
        setShowForm(false)
        setEditingItem(null)
        setForm(initialForm)
    }

    function handleChange(event) {
        const { name, value, type, checked } = event.target

        setForm(previous => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value,
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (!form.category_id) {
            setError('Please select a category.')
            return
        }

        try {
            setSaving(true)
            setError('')

            const payload = {
                ...form,
                price: Number(form.price),
                description: form.description.trim() || null,
                image_url: form.image_url.trim() || null,
            }

            if (editingItem) {
                await updateMenuItem(editingItem.id, payload)
            } else {
                await createMenuItem(payload)
            }

            closeForm()
            await loadData()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to save menu item.'
            )
        } finally {
            setSaving(false)
        }
    }

    async function toggleAvailability(item) {
        try {
            setError('')

            await updateMenuItem(item.id, {
                is_available: !item.is_available,
            })

            await loadData()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to update availability.'
            )
        }
    }

    async function handleDelete(item) {
        const confirmed = window.confirm(
            `Delete "${item.name}" from the menu?`
        )

        if (!confirmed) return

        try {
            setError('')
            await deleteMenuItem(item.id)
            await loadData()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to delete menu item.'
            )
        }
    }

    const filteredItems = items.filter(item => {
        const matchesSearch =
            item.name.toLowerCase().includes(search.toLowerCase())

        const matchesFilter =
            filter === 'ALL' ||
            (filter === 'VEG' && item.is_veg) ||
            (filter === 'NON_VEG' && !item.is_veg) ||
            (filter === 'AVAILABLE' && item.is_available) ||
            (filter === 'UNAVAILABLE' && !item.is_available)

        return matchesSearch && matchesFilter
    })

    const availableCount = items.filter(item => item.is_available).length
    const vegCount = items.filter(item => item.is_veg).length

    function getCategoryName(categoryId) {
        return categories.find(
            category => category.id === categoryId
        )?.name || 'Uncategorized'
    }

    if (loading) {
        return <div className={styles.loading}>Loading menu items...</div>
    }

    return (
        <div className={styles.page}>
            <div className={styles.pageHeader}>
                <div>
                    <h2>Menu Items</h2>
                    <p>Manage your restaurant food and drink items.</p>
                </div>

                <button
                    className={styles.addButton}
                    onClick={openCreateForm}
                >
                    + Add Menu Item
                </button>
            </div>

            {error && (
                <div className={styles.error}>
                    {typeof error === 'string'
                        ? error
                        : JSON.stringify(error)}
                </div>
            )}

            <div className={styles.stats}>
                <div className={styles.statCard}>
                    <span>Total Items</span>
                    <strong>{items.length}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Available</span>
                    <strong>{availableCount}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Vegetarian</span>
                    <strong>{vegCount}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Categories</span>
                    <strong>{categories.length}</strong>
                </div>
            </div>

            <div className={styles.toolbar}>
                <input
                    type="text"
                    placeholder="Search menu items..."
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                />

                <select
                    value={filter}
                    onChange={event => setFilter(event.target.value)}
                >
                    <option value="ALL">All Items</option>
                    <option value="VEG">Vegetarian</option>
                    <option value="NON_VEG">Non-Vegetarian</option>
                    <option value="AVAILABLE">Available</option>
                    <option value="UNAVAILABLE">Unavailable</option>
                </select>
            </div>

            <div className={styles.itemsGrid}>
                {filteredItems.map(item => (
                    <div className={styles.itemCard} key={item.id}>
                        <div className={styles.imageContainer}>
                            {item.image_url ? (
                                <img
                                    src={item.image_url}
                                    alt={item.name}
                                />
                            ) : (
                                <div className={styles.imagePlaceholder}>
                                    <span>🍽️</span>
                                    <small>No Image</small>
                                </div>
                            )}

                            <span
                                className={`${styles.foodType} ${item.is_veg
                                    ? styles.veg
                                    : styles.nonVeg
                                    }`}
                            >
                                {item.is_veg ? 'VEG' : 'NON-VEG'}
                            </span>
                        </div>

                        <div className={styles.itemContent}>
                            <div className={styles.itemHeading}>
                                <h3>{item.name}</h3>
                                <strong>₹{Number(item.price).toFixed(2)}</strong>
                            </div>

                            <p className={styles.category}>
                                {getCategoryName(item.category_id)}
                            </p>

                            <p className={styles.description}>
                                {item.description || 'No description added.'}
                            </p>

                            <span
                                className={
                                    item.is_available
                                        ? styles.available
                                        : styles.unavailable
                                }
                            >
                                {item.is_available
                                    ? 'Available'
                                    : 'Unavailable'}
                            </span>

                            <div className={styles.actions}>
                                <button
                                    className={styles.editButton}
                                    onClick={() => openEditForm(item)}
                                >
                                    Edit
                                </button>

                                <button
                                    className={styles.statusButton}
                                    onClick={() => toggleAvailability(item)}
                                >
                                    {item.is_available
                                        ? 'Disable'
                                        : 'Enable'}
                                </button>

                                <button
                                    className={styles.deleteButton}
                                    onClick={() => handleDelete(item)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredItems.length === 0 && (
                <div className={styles.empty}>
                    <span>🍽️</span>
                    <h3>No menu items found</h3>
                    <p>Add your first menu item to get started.</p>
                </div>
            )}

            {showForm && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <div className={styles.modalHeader}>
                            <div>
                                <h3>
                                    {editingItem
                                        ? 'Edit Menu Item'
                                        : 'Add Menu Item'}
                                </h3>
                                <p>Enter the food item details below.</p>
                            </div>

                            <button
                                className={styles.closeButton}
                                onClick={closeForm}
                                type="button"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <label>
                                Item Name *
                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Paneer Tikka"
                                    minLength={2}
                                    maxLength={150}
                                    required
                                />
                            </label>

                            <label>
                                Category *
                                <select
                                    name="category_id"
                                    value={form.category_id}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Category</option>

                                    {categories
                                        .filter(category => category.is_active)
                                        .map(category => (
                                            <option
                                                key={category.id}
                                                value={category.id}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                </select>
                            </label>

                            <label>
                                Price (₹) *
                                <input
                                    type="number"
                                    name="price"
                                    value={form.price}
                                    onChange={handleChange}
                                    placeholder="e.g. 199"
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </label>

                            <label>
                                Description
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Describe this menu item..."
                                    rows="3"
                                />
                            </label>

                            <label>
                                Image URL
                                <input
                                    type="url"
                                    name="image_url"
                                    value={form.image_url}
                                    onChange={handleChange}
                                    placeholder="https://example.com/image.jpg"
                                />
                            </label>

                            <div className={styles.checkboxGroup}>
                                <label>
                                    <input
                                        type="checkbox"
                                        name="is_veg"
                                        checked={form.is_veg}
                                        onChange={handleChange}
                                    />
                                    Vegetarian
                                </label>

                                <label>
                                    <input
                                        type="checkbox"
                                        name="is_available"
                                        checked={form.is_available}
                                        onChange={handleChange}
                                    />
                                    Available for ordering
                                </label>
                            </div>

                            <div className={styles.modalActions}>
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
                                        : editingItem
                                            ? 'Save Changes'
                                            : 'Add Item'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default MenuItems
