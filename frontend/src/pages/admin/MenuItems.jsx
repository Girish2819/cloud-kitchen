import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    Utensils,
    Plus,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Leaf,
    Drumstick,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    getAdminMenuItems,
    createMenuItem,
    updateMenuItem,
    updateMenuItemAvailability,
    updateMenuItemFeatured,
    deleteMenuItem,
} from "../../services/menu.service.js";

import {
    getAdminCategories,
} from "../../services/category.service.js";

import {
    getMenuStats,
} from "../../services/dashboard.service.js";

import StatCard from "../../components/admin/StatCard.jsx";
import MenuItemForm from "../../components/admin/MenuItemForm.jsx";
import MenuItemTable from "../../components/admin/MenuItemTable.jsx";
import MenuFilters from "../../components/admin/MenuFilters.jsx";

import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmModal from "../../components/common/ConfirmModal.jsx";
import Pagination from "../../components/common/Pagination.jsx";

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
    search: "",
    categoryId: "",
    isVeg: "",
    isFeatured: "",
    sort: "newest",
};

const INITIAL_PAGINATION = {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
};

export default function MenuItems() {

    const [items, setItems] = useState([]);

    const [categories, setCategories] =
        useState([]);

    const [stats, setStats] =
        useState(null);

    const [filters, setFilters] =
        useState(INITIAL_FILTERS);

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [pagination, setPagination] =
        useState(INITIAL_PAGINATION);

    const [loading, setLoading] =
        useState(true);

    const [metadataLoading, setMetadataLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [metadataError, setMetadataError] =
        useState("");

    const [refreshCount, setRefreshCount] =
        useState(0);

    const [formOpen, setFormOpen] =
        useState(false);

    const [editingItem, setEditingItem] =
        useState(null);

    const [confirmation, setConfirmation] =
        useState(null);

    const [confirmationError, setConfirmationError] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    const mutationRef = useRef(false);

    // ==============================
    // Debounced search
    // ==============================

    useEffect(() => {

        const timer = setTimeout(() => {

            setDebouncedSearch(
                filters.search.trim()
            );

        }, 350);

        return () => clearTimeout(timer);

    }, [filters.search]);

    // ==============================
    // Categories and global stats
    // ==============================

    useEffect(() => {

        let active = true;

        const fetchMetadata = async () => {

            setMetadataLoading(true);
            setMetadataError("");

            try {

                const [
                    categoryData,
                    statsData,
                ] = await Promise.all([

                    getAdminCategories(),
                    getMenuStats(),

                ]);

                if (!active) return;

                setCategories(categoryData);
                setStats(statsData.menu);

            } catch (err) {

                if (active) {

                    setMetadataError(
                        err.response?.data?.message ||
                        "Unable to load menu statistics or categories."
                    );

                }

            } finally {

                if (active) {
                    setMetadataLoading(false);
                }

            }
        };

        fetchMetadata();

        return () => {
            active = false;
        };

    }, [refreshCount]);

    // ==============================
    // Fetch menu items
    // ==============================

    const {
        categoryId,
        isVeg,
        isFeatured,
        sort,
    } = filters;

    useEffect(() => {

        let active = true;

        const fetchItems = async () => {

            setLoading(true);
            setError("");

            try {

                const params = {
                    page,
                    limit: PAGE_SIZE,
                    sort,
                };

                if (debouncedSearch) {
                    params.search = debouncedSearch;
                }

                if (categoryId) {
                    params.categoryId = categoryId;
                }

                if (isVeg !== "") {
                    params.isVeg = isVeg;
                }

                if (isFeatured !== "") {
                    params.isFeatured = isFeatured;
                }

                const result =
                    await getAdminMenuItems(params);

                if (!active) return;

                const totalPages = Number(
                    result.pagination?.totalPages || 0
                );

                const lastPage = Math.max(
                    1,
                    totalPages
                );

                if (page > lastPage) {

                    setPage(lastPage);
                    return;

                }

                setItems(result.items);

                setPagination(
                    result.pagination ||
                    INITIAL_PAGINATION
                );

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load menu items."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        };

        fetchItems();

        return () => {
            active = false;
        };

    }, [
        page,
        debouncedSearch,
        categoryId,
        isVeg,
        isFeatured,
        sort,
        refreshCount,
    ]);

    // ==============================
    // Filters and refresh
    // ==============================

    const handleFilterChange = (name, value) => {

        setFilters((previous) => ({
            ...previous,
            [name]: value,
        }));

        setPage(1);
    };

    const resetFilters = () => {

        setFilters(INITIAL_FILTERS);
        setDebouncedSearch("");
        setPage(1);

    };

    const refreshMenu = () => {

        setRefreshCount(
            (previous) => previous + 1
        );

    };

    // ==============================
    // Create and edit modals
    // ==============================

    const openCreateModal = () => {

        if (mutationRef.current) return;

        setEditingItem(null);
        setFormOpen(true);

    };

    const openEditModal = (item) => {

        if (mutationRef.current) return;

        setEditingItem(item);
        setFormOpen(true);

    };

    const closeFormModal = () => {

        if (mutationRef.current) return;

        setFormOpen(false);
        setEditingItem(null);

    };

    // ==============================
    // Create or update menu item
    // ==============================

    const handleSaveItem = async (data) => {

        if (mutationRef.current) return;

        mutationRef.current = true;
        setSubmitting(true);

        try {

            if (editingItem) {

                await updateMenuItem(
                    editingItem.id,
                    data
                );

                toast.success(
                    "Food item updated successfully."
                );

            } else {

                await createMenuItem(data);

                toast.success(
                    "Food item created successfully."
                );

                setPage(1);

            }

            setFormOpen(false);
            setEditingItem(null);

            refreshMenu();

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }
    };

    // ==============================
    // Confirmation modal
    // ==============================

    const openConfirmation = (type, item) => {

        if (mutationRef.current) return;

        setConfirmationError("");

        setConfirmation({
            type,
            item,
        });

    };

    const closeConfirmation = () => {

        if (mutationRef.current) return;

        setConfirmation(null);
        setConfirmationError("");

    };

    // ==============================
    // Availability, featured, delete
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

            const { type, item } = confirmation;

            if (type === "availability") {

                const nextStatus =
                    !item.is_available;

                await updateMenuItemAvailability(
                    item.id,
                    nextStatus
                );

                toast.success(
                    nextStatus
                        ? "Food item marked available."
                        : "Food item marked unavailable."
                );

            } else if (type === "featured") {

                const nextStatus =
                    !item.is_featured;

                await updateMenuItemFeatured(
                    item.id,
                    nextStatus
                );

                toast.success(
                    nextStatus
                        ? "Food item marked as featured."
                        : "Food item removed from featured."
                );

            } else if (type === "delete") {

                await deleteMenuItem(item.id);

                toast.success(
                    "Food item deleted successfully."
                );

            }

            setConfirmation(null);

            refreshMenu();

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
    // Confirmation messages
    // ==============================

    const selectedItem = confirmation?.item;

    const confirmationContent = {

        availability: {

            title: selectedItem?.is_available
                ? "Mark Food Unavailable?"
                : "Mark Food Available?",

            message: `Change availability of "${selectedItem?.name || ""}"?`,

            description: selectedItem?.is_available
                ? "Customers will no longer be able to order this food item."
                : "Customers can order this item when its category is active.",

            label: selectedItem?.is_available
                ? "Mark Unavailable"
                : "Mark Available",

            variant: "primary",
        },

        featured: {

            title: selectedItem?.is_featured
                ? "Remove Featured Food?"
                : "Feature Food Item?",

            message: `Change featured status of "${selectedItem?.name || ""}"?`,

            description: "Featured items can appear in the featured section when available and their category is active.",

            label: selectedItem?.is_featured
                ? "Remove Featured"
                : "Mark Featured",

            variant: "primary",
        },

        delete: {

            title: "Delete Food Item?",

            message: `Permanently delete "${selectedItem?.name || ""}"?`,

            description: "This action cannot be undone. The item will also be removed from customer carts. Historical order details will be preserved.",

            label: "Delete Food Item",

            variant: "danger",
        },
    };

    const currentConfirmation =
        confirmationContent[confirmation?.type];

    const activeCategories = categories.filter(
        (category) => category.is_active
    );

    const searchPending =
        filters.search.trim() !== debouncedSearch;

    const tableLoading =
        loading || searchPending;

    return (
        <section className="space-y-6">

            {/* Page header */}

            <div className="flex flex-wrap items-start justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900">

                        Menu Management

                    </h1>

                    <p className="mt-2 text-sm text-gray-500">

                        Manage food items, pricing,
                        availability and featured foods.

                    </p>

                </div>

                <div className="flex flex-wrap gap-3">

                    <Button
                        variant="outline"
                        onClick={refreshMenu}
                        disabled={
                            loading ||
                            metadataLoading ||
                            submitting
                        }
                    >

                        <RefreshCw
                            size={18}
                            className={
                                loading || metadataLoading
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Refresh

                    </Button>

                    <Button
                        onClick={openCreateModal}
                        disabled={
                            metadataLoading ||
                            submitting ||
                            Boolean(metadataError) ||
                            activeCategories.length === 0
                        }
                    >

                        <Plus size={20} />

                        Add Food Item

                    </Button>

                </div>

            </div>

            {/* Error messages */}

            {(error || metadataError) && (

                <div
                    role="alert"
                    className="space-y-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
                >

                    <div className="flex items-start gap-2">

                        <AlertCircle
                            size={20}
                            className="shrink-0"
                        />

                        <div>

                            {error && <p>{error}</p>}

                            {metadataError && (
                                <p>{metadataError}</p>
                            )}

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        onClick={refreshMenu}
                        disabled={
                            loading ||
                            metadataLoading ||
                            submitting
                        }
                    >

                        Try Again

                    </Button>

                </div>

            )}

            {!metadataLoading &&
                !metadataError &&
                activeCategories.length === 0 && (

                <div className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-700">

                    Create or activate a category before
                    adding food items.

                </div>

            )}

            {/* Global statistics */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

                <StatCard
                    title="Total Food Items"
                    value={stats?.total_menu_items ?? "—"}
                    icon={Utensils}
                    color="orange"
                    loading={metadataLoading}
                />

                <StatCard
                    title="Available Items"
                    value={stats?.available_items ?? "—"}
                    icon={CheckCircle2}
                    color="green"
                    loading={metadataLoading}
                />

                <StatCard
                    title="Unavailable Items"
                    value={stats?.unavailable_items ?? "—"}
                    icon={XCircle}
                    color="red"
                    loading={metadataLoading}
                />

                <StatCard
                    title="Vegetarian"
                    value={stats?.vegetarian_items ?? "—"}
                    icon={Leaf}
                    color="green"
                    loading={metadataLoading}
                />

                <StatCard
                    title="Non-Vegetarian"
                    value={stats?.non_vegetarian_items ?? "—"}
                    icon={Drumstick}
                    color="red"
                    loading={metadataLoading}
                />

            </div>

            {/* Search and filters */}

            <MenuFilters
                filters={filters}
                categories={categories}
                onChange={handleFilterChange}
                onReset={resetFilters}
            />

            {/* Results */}

            {!tableLoading && !error && (

                <p className="text-sm text-gray-500">

                    {pagination.total} matching food items

                </p>

            )}

            {/* Menu table */}

            <MenuItemTable
                items={items}
                loading={tableLoading}
                disabled={
                    submitting ||
                    tableLoading ||
                    metadataLoading ||
                    Boolean(error) ||
                    Boolean(metadataError)
                }
                onEdit={openEditModal}
                onToggleAvailability={(item) =>
                    openConfirmation("availability", item)
                }
                onToggleFeatured={(item) =>
                    openConfirmation("featured", item)
                }
                onDelete={(item) =>
                    openConfirmation("delete", item)
                }
            />

            {/* Pagination */}

            {!error && pagination.totalPages > 1 && (

                <Pagination
                    page={page}
                    totalPages={pagination.totalPages}
                    onPageChange={setPage}
                    disabled={tableLoading || submitting}
                />

            )}

            {/* Create and edit modal */}

            <Modal
                isOpen={formOpen}
                onClose={closeFormModal}
                title={
                    editingItem
                        ? "Edit Food Item"
                        : "Add New Food Item"
                }
                size="lg"
                closeDisabled={submitting}
            >

                {formOpen && (

                    <MenuItemForm
                        key={editingItem?.id || "new"}
                        item={editingItem}
                        categories={categories}
                        onSubmit={handleSaveItem}
                        onCancel={closeFormModal}
                        submitting={submitting}
                    />

                )}

            </Modal>

            {/* Confirmation modal */}

            <ConfirmModal
                isOpen={Boolean(confirmation)}
                title={currentConfirmation?.title}
                message={currentConfirmation?.message}
                description={currentConfirmation?.description}
                confirmLabel={currentConfirmation?.label}
                variant={currentConfirmation?.variant}
                loading={submitting}
                error={confirmationError}
                onConfirm={handleConfirmAction}
                onClose={closeConfirmation}
            />

        </section>
    );
}