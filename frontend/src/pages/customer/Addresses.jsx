import {
    useState,
    useEffect,
    useRef,
} from "react";

import {
    MapPin,
    Plus,
    AlertCircle,
    RefreshCw,
    Trash2,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth.js";

import AddressCard from "../../components/customer/AddressCard.jsx";
import AddressForm from "../../components/customer/AddressForm.jsx";

import Modal from "../../components/common/Modal.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";

import {
    getAddresses,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
} from "../../services/address.service.js";

export default function Addresses() {

    const { user } = useAuth();

    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    const [formOpen, setFormOpen] = useState(false);
    const [editingAddress, setEditingAddress] = useState(null);
    const [deletingAddress, setDeletingAddress] = useState(null);

    const mutationRef = useRef(false);

    // Fetch customer addresses.

    useEffect(() => {

        let active = true;

        const fetchAddresses = async () => {

            setLoading(true);
            setError("");

            try {

                const data = await getAddresses();

                if (active) {
                    setAddresses(
                        Array.isArray(data) ? data : []
                    );
                }

            } catch (err) {

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch addresses."
                    );
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        fetchAddresses();

        return () => {
            active = false;
        };

    }, [retryCount]);

    // Refresh addresses after mutation.

    const refreshAddresses = async () => {

        try {

            const data = await getAddresses();

            setAddresses(
                Array.isArray(data) ? data : []
            );

            setError("");

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to refresh addresses."
            );

            toast.error(
                "Changes saved, but refreshing failed."
            );

        }

    };

    // Open create address form.

    const handleAdd = () => {

        setEditingAddress(null);
        setFormOpen(true);

    };

    // Open edit address form.

    const handleEdit = (address) => {

        setEditingAddress(address);
        setFormOpen(true);

    };

    // Close address form.

    const handleCloseForm = () => {

        if (mutationRef.current) return;

        setFormOpen(false);
        setEditingAddress(null);

    };

    // Create or update address.

    const handleSave = async (payload) => {

        if (mutationRef.current) return;

        mutationRef.current = true;
        setSubmitting(true);

        try {

            if (editingAddress) {

                await updateAddress(
                    editingAddress.id,
                    payload
                );

                toast.success(
                    "Address updated successfully"
                );

            } else {

                await createAddress(payload);

                toast.success(
                    "Address added successfully"
                );

            }

            setFormOpen(false);
            setEditingAddress(null);

            await refreshAddresses();

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }

    };

    // Delete address.

    const handleDelete = async () => {

        if (
            !deletingAddress ||
            mutationRef.current
        ) return;

        mutationRef.current = true;
        setSubmitting(true);

        try {

            await deleteAddress(deletingAddress.id);

            toast.success(
                "Address deleted successfully"
            );

            setDeletingAddress(null);

            await refreshAddresses();

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                "Unable to delete address."
            );

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }

    };

    // Set default address.

    const handleSetDefault = async (id) => {

        if (mutationRef.current) return;

        mutationRef.current = true;
        setSubmitting(true);

        try {

            await setDefaultAddress(id);

            toast.success(
                "Default address updated"
            );

            await refreshAddresses();

        } catch (err) {

            toast.error(
                err.response?.data?.message ||
                "Unable to update default address."
            );

        } finally {

            mutationRef.current = false;
            setSubmitting(false);

        }

    };

    return (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

            {/* Page header */}

            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        My Addresses
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Manage your saved delivery addresses.
                    </p>

                </div>

                <div className="flex items-center gap-3">

                    <Button
                        variant="secondary"
                        disabled={loading || submitting}
                        onClick={() =>
                            setRetryCount((previous) => previous + 1)
                        }
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </Button>

                    <Button
                        onClick={handleAdd}
                        disabled={loading || submitting}
                    >
                        <Plus size={20} />
                        Add Address
                    </Button>

                </div>

            </div>

            {/* Loading state */}

            {loading ? (

                <Loader message="Loading your addresses..." />

            ) : error ? (

                <EmptyState
                    icon={AlertCircle}
                    title="Unable to load addresses"
                    description={error}
                    actionLabel="Try Again"
                    onAction={() =>
                        setRetryCount((previous) => previous + 1)
                    }
                />

            ) : addresses.length === 0 ? (

                <EmptyState
                    icon={MapPin}
                    title="No saved addresses"
                    description="Add your first delivery address to start placing orders."
                    actionLabel="Add Address"
                    onAction={handleAdd}
                />

            ) : (

                <>

                    <p className="mb-5 text-sm text-gray-500">

                        {addresses.length} saved{" "}

                        {addresses.length === 1
                            ? "address"
                            : "addresses"}

                    </p>

                    {/* Address grid */}

                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                        {addresses.map((address) => (

                            <AddressCard
                                key={address.id}
                                address={address}
                                onEdit={handleEdit}
                                onDelete={setDeletingAddress}
                                onSetDefault={handleSetDefault}
                                disabled={submitting}
                            />

                        ))}

                        {/* Add address card */}

                        <button
                            type="button"
                            onClick={handleAdd}
                            disabled={submitting}
                            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white p-6 text-gray-500 transition hover:border-primary hover:bg-primary-light hover:text-primary disabled:opacity-50"
                        >

                            <div className="rounded-full bg-primary-light p-4 text-primary">
                                <Plus size={30} />
                            </div>

                            <span className="font-bold">
                                Add New Address
                            </span>

                            <span className="text-sm">
                                Save another delivery location
                            </span>

                        </button>

                    </div>

                </>

            )}

            {/* Add / Edit address modal */}

            <Modal
                isOpen={formOpen}
                onClose={handleCloseForm}
                title={
                    editingAddress
                        ? "Edit Address"
                        : "Add New Address"
                }
                size="lg"
                closeDisabled={submitting}
            >

                {formOpen && (

                    <AddressForm
                        key={editingAddress?.id || "new-address"}
                        address={editingAddress}
                        user={user}
                        onSubmit={handleSave}
                        onCancel={handleCloseForm}
                        submitting={submitting}
                    />

                )}

            </Modal>

            {/* Delete confirmation modal */}

            <Modal
                isOpen={Boolean(deletingAddress)}
                onClose={() => {
                    if (!mutationRef.current) {
                        setDeletingAddress(null);
                    }
                }}
                title="Delete Address"
                size="sm"
                closeDisabled={submitting}
            >

                {deletingAddress && (

                    <div>

                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">

                            <Trash2 size={28} />

                        </div>

                        <p className="text-center text-gray-600">

                            Are you sure you want to delete your{" "}

                            <strong className="capitalize">
                                {deletingAddress.label}
                            </strong>

                            {" "}address?

                        </p>

                        <p className="mt-3 rounded-xl bg-gray-50 p-3 text-center text-sm text-gray-500">

                            {deletingAddress.address_line1}

                            {", "}

                            {deletingAddress.city}

                        </p>

                        <p className="mt-3 text-center text-xs text-gray-500">
                            This action cannot be undone.
                        </p>

                        <div className="mt-6 flex gap-3">

                            <Button
                                variant="secondary"
                                disabled={submitting}
                                onClick={() =>
                                    setDeletingAddress(null)
                                }
                                className="flex-1"
                            >
                                Cancel
                            </Button>

                            <Button
                                variant="danger"
                                loading={submitting}
                                onClick={handleDelete}
                                className="flex-1"
                            >
                                Delete
                            </Button>

                        </div>

                    </div>

                )}

            </Modal>

        </section>
    );
}