import { useState } from "react";

import {
    MapPin,
    Plus,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../../hooks/useAuth.js";

import AddressCard from "./AddressCard.jsx";
import AddressForm from "./AddressForm.jsx";

import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";
import Loader from "../common/Loader.jsx";

import {
    createAddress,
} from "../../services/address.service.js";

export default function AddressSelector({
    addresses = [],
    selectedAddressId,
    onSelect,
    onAddressCreated,
    loading = false,
    disabled = false,
    error = "",
    onRetry,
}) {
    const { user } = useAuth();

    const [formOpen, setFormOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Close the address form.

    const handleClose = () => {
        if (!submitting) {
            setFormOpen(false);
        }
    };

    // Create an address during checkout.

    const handleCreateAddress = async (payload) => {
        if (submitting) return;

        setSubmitting(true);

        try {
            const address = await createAddress(payload);

            onAddressCreated(address);

            onSelect(address.id);

            setFormOpen(false);

            toast.success(
                "Delivery address added successfully"
            );

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

            {/* Section header */}

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

                <div className="flex items-center gap-3">

                    <div className="rounded-xl bg-primary-light p-3 text-primary">

                        <MapPin size={23} />

                    </div>

                    <div>

                        <h2 className="text-xl font-bold text-gray-900">

                            Delivery Address

                        </h2>

                        <p className="mt-1 text-sm text-gray-500">

                            Where should we deliver your order?

                        </p>

                    </div>

                </div>

                <Button
                    variant="outline"
                    disabled={disabled || loading || submitting}
                    onClick={() => setFormOpen(true)}
                >

                    <Plus size={17} />

                    Add Address

                </Button>

            </div>

            {/* Loading state */}

            {loading ? (

                <Loader message="Loading addresses..." />

            ) : error ? (

                <div className="rounded-xl bg-red-50 p-4">

                    <div className="flex items-center gap-2 text-sm text-red-700">

                        <AlertCircle size={18} />

                        {error}

                    </div>

                    {onRetry && (

                        <Button
                            variant="secondary"
                            onClick={onRetry}
                            disabled={disabled}
                            className="mt-3"
                        >

                            Try Again

                        </Button>

                    )}

                </div>

            ) : addresses.length === 0 ? (

                <div className="rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">

                    <MapPin
                        size={36}
                        className="mx-auto mb-3 text-gray-400"
                    />

                    <h3 className="font-bold text-gray-900">

                        No delivery address

                    </h3>

                    <p className="mt-2 text-sm text-gray-500">

                        Add a delivery address to continue.

                    </p>

                    <Button
                        onClick={() => setFormOpen(true)}
                        disabled={disabled || submitting}
                        className="mt-4"
                    >

                        <Plus size={18} />

                        Add New Address

                    </Button>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2">

                    {addresses.map((address) => (

                        <AddressCard
                            key={address.id}
                            address={address}
                            selectable
                            selected={
                                String(selectedAddressId) ===
                                String(address.id)
                            }
                            onSelect={onSelect}
                            disabled={disabled || submitting}
                        />

                    ))}

                </div>

            )}

            {/* Add address modal */}

            <Modal
                isOpen={formOpen}
                onClose={handleClose}
                title="Add Delivery Address"
                size="lg"
                closeDisabled={submitting}
            >

                {formOpen && (

                    <AddressForm
                        user={user}
                        onSubmit={handleCreateAddress}
                        onCancel={handleClose}
                        submitting={submitting}
                    />

                )}

            </Modal>

        </section>
    );
}