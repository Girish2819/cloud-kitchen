import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    Layers,
    Plus,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    getAdminCategories,
    createCategory,
    updateCategory,
    updateCategoryStatus,
    deleteCategory,
} from "../../services/category.service.js";

import StatCard from "../../components/admin/StatCard.jsx";
import CategoryTable from "../../components/admin/CategoryTable.jsx";
import CategoryForm from "../../components/admin/CategoryForm.jsx";

import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";

export default function Categories() {

    const [categories, setCategories] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [formOpen, setFormOpen] =
        useState(false);

    const [editingCategory, setEditingCategory] =
        useState(null);

    const [confirmation, setConfirmation] =
        useState(null);

    const [confirmationError, setConfirmationError] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const mutationRef = useRef(false);

    // ==============================
    // Fetch categories
    // ==============================

    useEffect(() => {

        let active = true;

        const fetchCategories = async () => {

            setLoading(true);
            setError("");

            try {

                const data = await getAdminCategories();

                if (!active) return;

                if (!Array.isArray(data)) {
                    throw new Error("Invalid category response.");
                }

                setCategories(data);

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load categories."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        fetchCategories();

        return () => {
            active = false;
        };

    }, [refreshCount]);

    // ==============================
    // Refresh
    // ==============================

    const refreshCategories = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    // ==============================
    // Category statistics
    // ==============================

    const totalCategories = categories.length;

    const activeCategories = categories.filter(
        (category) => category.is_active
    ).length;

    const inactiveCategories =
        totalCategories - activeCategories;

    // ==============================
    // Search and filtering
    // ==============================

    const searchTerm =
        search.trim().toLowerCase();

    const filteredCategories = categories.filter(
        (category) => {

            const matchesSearch = [
                category.name,
                category.slug,
                category.description,
            ].some((value) =>
                String(value || "")
                    .toLowerCase()
                    .includes(searchTerm)
            );

            const matchesStatus =
                statusFilter === "all" ||
                (
                    statusFilter === "active" &&
                    category.is_active
                ) ||
                (
                    statusFilter === "inactive" &&
                    !category.is_active
                );

            return matchesSearch && matchesStatus;
        }
    );

    // ==============================
    // Create category modal
    // ==============================

    const openCreateModal = () => {

        if (mutationRef.current) return;

        setEditingCategory(null);
        setFormOpen(true);

    };

    // ==============================
    // Edit category modal
    // ==============================

    const openEditModal = (category) => {

        if (mutationRef.current) return;

        setEditingCategory(category);
        setFormOpen(true);

    };

    const closeFormModal = () => {

        if (mutationRef.current) return;

        setFormOpen(false);
        setEditingCategory(null);

    };

    // ==============================
    // Create or update category
    // ==============================

    const handleSaveCategory = async (data) => {

        if (mutationRef.current) return;

        mutationRef.current = true;
        setSubmitting(true);

        try {

            if (editingCategory) {

                await updateCategory(
                    editingCategory.id,
                    data
                );

                toast.success(
                    "Category updated successfully."
                );

            } else {

                await createCategory(data);

                toast.success(
                    "Category created successfully."
                );

            }

            setFormOpen(false);
            setEditingCategory(null);

            refreshCategories();

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }
    };

    // ==============================
    // Status confirmation
    // ==============================

    const openStatusConfirmation = (category) => {

        if (mutationRef.current) return;

        setConfirmationError("");

        setConfirmation({
            type: "status",
            category,
        });

    };

    // ==============================
    // Delete confirmation
    // ==============================

    const openDeleteConfirmation = (category) => {

        if (mutationRef.current) return;

        setConfirmationError("");

        setConfirmation({
            type: "delete",
            category,
        });

    };

    const closeConfirmation = () => {

        if (mutationRef.current) return;

        setConfirmation(null);
        setConfirmationError("");

    };

    // ==============================
    // Execute confirmed action
    // ==============================

    const handleConfirmAction = async () => {

        if (
            !confirmation ||
            mutationRef.current
        ) {
            return;
        }

        mutationRef.current = true;

        setSubmitting(true);
        setConfirmationError("");

        try {

            const { type, category } =
                confirmation;

            if (type === "delete") {

                await deleteCategory(category.id);

                toast.success(
                    "Category deleted successfully."
                );

            } else if (type === "status") {

                const nextStatus =
                    !category.is_active;

                await updateCategoryStatus(
                    category.id,
                    nextStatus
                );

                toast.success(
                    nextStatus
                        ? "Category activated successfully."
                        : "Category deactivated successfully."
                );

            }

            setConfirmation(null);

            refreshCategories();

        } catch (err) {

            setConfirmationError(
                err.response?.data?.message ||
                "Unable to complete this action."
            );

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }
    };

    // ==============================
    // Confirmation content
    // ==============================

    const isDelete =
        confirmation?.type === "delete";

    const isDeactivating =
        confirmation?.category?.is_active === true;

    const categoryName =
        confirmation?.category?.name || "";

    const confirmationTitle = isDelete
        ? "Delete Category?"
        : isDeactivating
            ? "Deactivate Category?"
            : "Activate Category?";

    const confirmationLabel = isDelete
        ? "Delete Category"
        : isDeactivating
            ? "Deactivate Category"
            : "Activate Category";

    const confirmationMessage = isDelete
        ? `Are you sure you want to permanently delete "${categoryName}"?`
        : `Are you sure you want to ${
            isDeactivating ? "deactivate" : "activate"
        } "${categoryName}"?`;

    const confirmationDescription = isDelete
        ? "This action cannot be undone. Categories containing menu items cannot be deleted."
        : isDeactivating
            ? "This category and its menu items will be hidden from the customer website."
            : "This category will become visible again. Individually unavailable menu items will remain unavailable.";

    return (
        <section className="space-y-6">

            {/* Page header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900">

                        Category Management

                    </h1>

                    <p className="mt-2 text-sm text-gray-500">

                        Create, organize and manage your food categories.

                    </p>

                </div>

                <div className="flex flex-wrap gap-3">

                    <Button
                        variant="outline"
                        onClick={refreshCategories}
                        disabled={loading || submitting}
                    >

                        <RefreshCw
                            size={18}
                            className={loading ? "animate-spin" : ""}
                        />

                        Refresh

                    </Button>

                    <Button
                        onClick={openCreateModal}
                        disabled={loading || submitting}
                    >

                        <Plus size={20} />

                        Add Category

                    </Button>

                </div>

            </div>

            {/* Error message */}

            {error && (

                <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >

                    <div className="flex items-center gap-2">

                        <AlertCircle
                            size={20}
                            className="shrink-0"
                        />

                        {error}

                    </div>

                    <Button
                        variant="outline"
                        onClick={refreshCategories}
                        disabled={loading || submitting}
                    >
                        Try Again
                    </Button>

                </div>

            )}

            {/* Statistics */}

            <div className="grid gap-4 sm:grid-cols-3">

                <StatCard
                    title="Total Categories"
                    value={totalCategories}
                    icon={Layers}
                    color="orange"
                    loading={loading}
                    description="All food categories"
                />

                <StatCard
                    title="Active Categories"
                    value={activeCategories}
                    icon={CheckCircle2}
                    color="green"
                    loading={loading}
                    description="Visible on customer website"
                />

                <StatCard
                    title="Inactive Categories"
                    value={inactiveCategories}
                    icon={XCircle}
                    color="red"
                    loading={loading}
                    description="Hidden from customers"
                />

            </div>

            {/* Search and filters */}

            <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">

                <div className="relative flex-1">

                    <Search
                        size={20}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="search"
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Search categories..."
                        aria-label="Search categories"
                        className="w-full rounded-xl border border-gray-200 py-3 pl-12 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-orange-100"
                    />

                </div>

                <select
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                    aria-label="Filter category status"
                    className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary"
                >

                    <option value="all">
                        All Statuses
                    </option>

                    <option value="active">
                        Active
                    </option>

                    <option value="inactive">
                        Inactive
                    </option>

                </select>

                <Button
                    variant="outline"
                    onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                    }}
                    disabled={
                        !search &&
                        statusFilter === "all"
                    }
                >

                    Reset Filters

                </Button>

            </div>

            {/* Results count */}

            {!loading && !error && (

                <p className="text-sm text-gray-500">

                    Showing {filteredCategories.length} of{" "}
                    {totalCategories} categories

                </p>

            )}

            {/* Category table */}

            <CategoryTable
                categories={filteredCategories}
                loading={loading}
                disabled={submitting || loading || Boolean(error)}
                onEdit={openEditModal}
                onToggleStatus={openStatusConfirmation}
                onDelete={openDeleteConfirmation}
            />

            {/* Create and edit modal */}

            <Modal
                isOpen={formOpen}
                onClose={closeFormModal}
                title={
                    editingCategory
                        ? "Edit Category"
                        : "Add New Category"
                }
                size="lg"
                closeDisabled={submitting}
            >

                {formOpen && (

                    <CategoryForm
                        key={editingCategory?.id || "new"}
                        category={editingCategory}
                        onSubmit={handleSaveCategory}
                        onCancel={closeFormModal}
                        submitting={submitting}
                    />

                )}

            </Modal>

            {/* Confirmation modal */}

            <ConfirmModal
                isOpen={Boolean(confirmation)}
                title={confirmationTitle}
                message={confirmationMessage}
                description={confirmationDescription}
                confirmLabel={confirmationLabel}
                variant={
                    isDelete
                        ? "danger"
                        : "primary"
                }
                loading={submitting}
                error={confirmationError}
                onConfirm={handleConfirmAction}
                onClose={closeConfirmation}
            />

        </section>
    );
}