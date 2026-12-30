
import { useEffect, useMemo, useState } from 'react'
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Folder,
    FolderOpen,
    ChevronDown,
    ChevronRight,
    RefreshCw,
} from 'lucide-react'

import {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from '../../services/categories'

import styles from './Categories.module.css'

function Categories() {
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [search, setSearch] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editingCategory, setEditingCategory] = useState(null)
    const [expanded, setExpanded] = useState({})

    const [form, setForm] = useState({
        name: '',
        description: '',
        parent_id: '',
        display_order: 0,
    })

    async function loadCategories() {
        try {
            setLoading(true)
            setError('')
            const data = await getCategories()
            setCategories(Array.isArray(data) ? data : [])
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to load categories.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        let active = true

        getCategories()
            .then((data) => {
                if (active) {
                    setCategories(Array.isArray(data) ? data : [])
                }
            })
            .catch((err) => {
                if (active) {
                    setError(
                        err.response?.data?.detail ||
                        'Unable to load categories.'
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

    const parentCategories = useMemo(
        () => categories.filter(category => !category.parent_id),
        [categories]
    )

    const filteredCategories = useMemo(() => {
        const term = search.trim().toLowerCase()

        if (!term) return categories

        return categories.filter(category =>
            category.name.toLowerCase().includes(term) ||
            (category.description || '').toLowerCase().includes(term)
        )
    }, [categories, search])

    const rootCategories = filteredCategories.filter(
        category => !category.parent_id
    )

    function getChildren(parentId) {
        return filteredCategories.filter(
            category => category.parent_id === parentId
        )
    }

    function toggleExpanded(id) {
        setExpanded(current => ({
            ...current,
            [id]: !current[id],
        }))
    }

    function openCreateForm(parentId = '') {
        setEditingCategory(null)
        setForm({
            name: '',
            description: '',
            parent_id: parentId,
            display_order: 0,
        })
        setError('')
        setSuccess('')
        setShowForm(true)
    }

    function openEditForm(category) {
        setEditingCategory(category)
        setForm({
            name: category.name,
            description: category.description || '',
            parent_id: category.parent_id || '',
            display_order: category.display_order,
        })
        setError('')
        setSuccess('')
        setShowForm(true)
    }

    function closeForm() {
        if (saving) return
        setShowForm(false)
        setEditingCategory(null)
    }

    function handleChange(event) {
        const { name, value } = event.target

        setForm(current => ({
            ...current,
            [name]: name === 'display_order'
                ? Number(value)
                : value,
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (form.name.trim().length < 2) {
            setError('Category name must contain at least 2 characters.')
            return
        }

        const payload = {
            name: form.name.trim(),
            description: form.description.trim() || null,
            parent_id: form.parent_id || null,
            display_order: Number(form.display_order),
        }

        try {
            setSaving(true)
            setError('')

            if (editingCategory) {
                await updateCategory(editingCategory.id, payload)
                setSuccess('Category updated successfully.')
            } else {
                await createCategory(payload)
                setSuccess('Category created successfully.')
            }

            setShowForm(false)
            setEditingCategory(null)
            await loadCategories()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to save category.'
            )
        } finally {
            setSaving(false)
        }
    }

    async function handleToggleStatus(category) {
        try {
            setError('')
            await updateCategory(category.id, {
                is_active: !category.is_active,
            })
            setSuccess(
                category.is_active
                    ? 'Category deactivated.'
                    : 'Category activated.'
            )
            await loadCategories()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to update category status.'
            )
        }
    }

    async function handleDelete(category) {
        const confirmed = window.confirm(
            `Delete "${category.name}"? This action cannot be undone.`
        )

        if (!confirmed) return

        try {
            setError('')
            setSuccess('')
            await deleteCategory(category.id)
            setSuccess('Category deleted successfully.')
            await loadCategories()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Unable to delete category. Check whether it has subcategories or menu items.'
            )
        }
    }

    function renderCategory(category, level = 0) {
        const children = getChildren(category.id)
        const isExpanded = expanded[category.id] || search.trim() !== ''

        return (
            <div className={styles.categoryGroup} key={category.id}>
                <div
                    className={styles.categoryRow}
                    style={{ paddingLeft: `${16 + level * 28}px` }}
                >
                    <button
                        type="button"
                        className={styles.expandButton}
                        onClick={() => toggleExpanded(category.id)}
                        aria-label="Expand category"
                    >
                        {children.length > 0 ? (
                            isExpanded
                                ? <ChevronDown size={17} />
                                : <ChevronRight size={17} />
                        ) : (
                            <span className={styles.expandPlaceholder} />
                        )}
                    </button>

                    <div className={styles.categoryIcon}>
                        {children.length > 0
                            ? <FolderOpen size={20} />
                            : <Folder size={20} />}
                    </div>

                    <div className={styles.categoryInfo}>
                        <div className={styles.categoryName}>
                            {category.name}
                        </div>
                        <div className={styles.categoryDescription}>
                            {category.description || 'No description'}
                        </div>
                    </div>

                    <span className={styles.orderBadge}>
                        Order {category.display_order}
                    </span>

                    <span
                        className={`${styles.status} ${category.is_active
                                ? styles.active
                                : styles.inactive
                            }`}
                    >
                        {category.is_active ? 'Active' : 'Inactive'}
                    </span>

                    <div className={styles.actions}>
                        {level === 0 && (
                            <button
                                type="button"
                                title="Add subcategory"
                                onClick={() => openCreateForm(category.id)}
                            >
                                <Plus size={17} />
                            </button>
                        )}

                        <button
                            type="button"
                            title="Edit category"
                            onClick={() => openEditForm(category)}
                        >
                            <Pencil size={16} />
                        </button>

                        <button
                            type="button"
                            title={
                                category.is_active
                                    ? 'Deactivate category'
                                    : 'Activate category'
                            }
                            onClick={() => handleToggleStatus(category)}
                        >
                            <RefreshCw size={16} />
                        </button>

                        <button
                            type="button"
                            title="Delete category"
                            className={styles.deleteButton}
                            onClick={() => handleDelete(category)}
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>

                {isExpanded && children.length > 0 && (
                    <div className={styles.children}>
                        {children.map(child =>
                            renderCategory(child, level + 1)
                        )}
                    </div>
                )}
            </div>
        )
    }

    const activeCount = categories.filter(
        category => category.is_active
    ).length

    const subcategoryCount = categories.filter(
        category => category.parent_id
    ).length

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h2>Categories</h2>
                    <p>Organise your restaurant menu into categories.</p>
                </div>

                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => openCreateForm()}
                >
                    <Plus size={18} />
                    Add Category
                </button>
            </div>

            {error && (
                <div className={styles.alertError}>
                    {error}
                    <button onClick={() => setError('')}>
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className={styles.alertSuccess}>
                    {success}
                    <button onClick={() => setSuccess('')}>
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className={styles.stats}>
                <div className={styles.statCard}>
                    <span>Total Categories</span>
                    <strong>{categories.length}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Main Categories</span>
                    <strong>{parentCategories.length}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Subcategories</span>
                    <strong>{subcategoryCount}</strong>
                </div>

                <div className={styles.statCard}>
                    <span>Active Categories</span>
                    <strong>{activeCount}</strong>
                </div>
            </div>

            <div className={styles.categoryPanel}>
                <div className={styles.panelHeader}>
                    <div>
                        <h3>Menu Structure</h3>
                        <p>Manage your categories and subcategories.</p>
                    </div>

                    <div className={styles.searchBox}>
                        <Search size={17} />
                        <input
                            type="text"
                            placeholder="Search categories..."
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className={styles.emptyState}>
                        Loading categories...
                    </div>
                ) : rootCategories.length === 0 ? (
                    <div className={styles.emptyState}>
                        <Folder size={32} />
                        <h3>No categories found</h3>
                        <p>Create your first category to organise your menu.</p>
                        <button
                            type="button"
                            className={styles.addButton}
                            onClick={() => openCreateForm()}
                        >
                            <Plus size={17} />
                            Create Category
                        </button>
                    </div>
                ) : (
                    <div className={styles.categoryList}>
                        {rootCategories.map(category =>
                            renderCategory(category)
                        )}
                    </div>
                )}
            </div>

            {showForm && (
                <div
                    className={styles.modalOverlay}
                    onMouseDown={event => {
                        if (event.target === event.currentTarget) {
                            closeForm()
                        }
                    }}
                >
                    <div className={styles.modal}>
                        <div className={styles.modalHeader}>
                            <div>
                                <h3>
                                    {editingCategory
                                        ? 'Edit Category'
                                        : form.parent_id
                                            ? 'Add Subcategory'
                                            : 'Add Category'}
                                </h3>
                                <p>Enter the category information below.</p>
                            </div>

                            <button
                                type="button"
                                onClick={closeForm}
                                disabled={saving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <label>
                                Category Name *
                                <input
                                    type="text"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Starters"
                                    maxLength={100}
                                    required
                                />
                            </label>

                            <label>
                                Description
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Describe this category..."
                                    maxLength={300}
                                    rows={3}
                                />
                            </label>

                            <label>
                                Parent Category
                                <select
                                    name="parent_id"
                                    value={form.parent_id}
                                    onChange={handleChange}
                                >
                                    <option value="">None (Main Category)</option>
                                    {parentCategories
                                        .filter(category =>
                                            category.id !== editingCategory?.id
                                        )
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
                                Display Order
                                <input
                                    type="number"
                                    name="display_order"
                                    min="0"
                                    value={form.display_order}
                                    onChange={handleChange}
                                />
                            </label>

                            {editingCategory && (
                                <label>
                                    Status
                                    <select
                                        value={
                                            editingCategory.is_active
                                                ? 'true'
                                                : 'false'
                                        }
                                        onChange={event =>
                                            setEditingCategory(current => ({
                                                ...current,
                                                is_active:
                                                    event.target.value === 'true',
                                            }))
                                        }
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </label>
                            )}

                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={closeForm}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className={styles.addButton}
                                    disabled={saving}
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingCategory
                                            ? 'Save Changes'
                                            : 'Create Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Categories
