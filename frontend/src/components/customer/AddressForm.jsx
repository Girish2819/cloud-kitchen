import { useState } from "react";

import {
    House,
    Briefcase,
    MapPin,
    User,
    Phone,
} from "lucide-react";

import Input from "../common/Input.jsx";
import Button from "../common/Button.jsx";

const ADDRESS_TYPES = [
    {
        value: "home",
        label: "Home",
        icon: House,
    },
    {
        value: "office",
        label: "Office",
        icon: Briefcase,
    },
    {
        value: "other",
        label: "Other",
        icon: MapPin,
    },
];

export default function AddressForm({
    address = null,
    user = null,
    onSubmit,
    onCancel,
    submitting = false,
}) {
    const isEditing = Boolean(address);

    const [form, setForm] = useState({
        label: address?.label || "home",
        fullName: address?.full_name || user?.name || "",
        phone: address?.phone || user?.phone || "",
        addressLine1: address?.address_line1 || "",
        addressLine2: address?.address_line2 || "",
        landmark: address?.landmark || "",
        city: address?.city || "",
        state: address?.state || "",
        pincode: address?.pincode || "",
        isDefault: address?.is_default || false,
    });

    const [errors, setErrors] = useState({});
    const [generalError, setGeneralError] = useState("");

    // Handle input changes.

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [field]: "",
        }));

        setGeneralError("");
    };

    // Validate form.

    const validateForm = () => {
        const validationErrors = {};

        const fullName = form.fullName.trim();

        if (fullName.length < 2 || fullName.length > 100) {
            validationErrors.fullName =
                "Enter a valid full name.";
        }

        if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
            validationErrors.phone =
                "Enter a valid 10-digit mobile number.";
        }

        const addressLine1 = form.addressLine1.trim();

        if (
            addressLine1.length < 5 ||
            addressLine1.length > 255
        ) {
            validationErrors.addressLine1 =
                "Enter an address between 5 and 255 characters.";
        }

        if (form.addressLine2.trim().length > 255) {
            validationErrors.addressLine2 =
                "Address line 2 is too long.";
        }

        if (form.landmark.trim().length > 150) {
            validationErrors.landmark =
                "Landmark is too long.";
        }

        if (
            form.city.trim().length < 2 ||
            form.city.trim().length > 100
        ) {
            validationErrors.city =
                "Enter a valid city.";
        }

        if (
            form.state.trim().length < 2 ||
            form.state.trim().length > 100
        ) {
            validationErrors.state =
                "Enter a valid state.";
        }

        if (!/^[1-9]\d{5}$/.test(form.pincode.trim())) {
            validationErrors.pincode =
                "Enter a valid 6-digit PIN code.";
        }

        setErrors(validationErrors);

        return Object.keys(validationErrors).length === 0;
    };

    // Submit address.

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting) return;

        setGeneralError("");

        if (!validateForm()) return;

        const payload = {
            label: form.label,
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            addressLine1: form.addressLine1.trim(),
            addressLine2: form.addressLine2.trim() || null,
            landmark: form.landmark.trim() || null,
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
        };

        // Default address is handled separately during editing.

        if (!isEditing) {
            payload.isDefault = form.isDefault;
        }

        try {
            await onSubmit(payload);
        } catch (error) {
            const response = error.response?.data;

            if (Array.isArray(response?.errors)) {
                const backendErrors = {};

                response.errors.forEach((item) => {
                    if (item.field) {
                        backendErrors[item.field] =
                            item.message || item.msg;
                    }
                });

                setErrors(backendErrors);
            }

            setGeneralError(
                response?.message ||
                error.message ||
                "Unable to save address."
            );
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5"
            noValidate
        >

            {/* General error */}

            {generalError && (
                <div
                    role="alert"
                    className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                    {generalError}
                </div>
            )}

            {/* Address type */}

            <div>

                <p className="mb-3 text-sm font-semibold text-gray-700">
                    Address Type
                </p>

                <div className="grid grid-cols-3 gap-3">

                    {ADDRESS_TYPES.map(
                        ({ value, label, icon: Icon }) => (

                            <button
                                key={value}
                                type="button"
                                disabled={submitting}
                                aria-pressed={form.label === value}
                                onClick={() =>
                                    updateField("label", value)
                                }
                                className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                                    form.label === value
                                        ? "border-primary bg-primary-light text-primary"
                                        : "border-gray-200 text-gray-600 hover:border-primary"
                                }`}
                            >
                                <Icon size={21} />

                                {label}
                            </button>

                        )
                    )}

                </div>

            </div>

            {/* Full name */}

            <Input
                label="Full Name"
                name="fullName"
                icon={User}
                value={form.fullName}
                onChange={(event) =>
                    updateField("fullName", event.target.value)
                }
                placeholder="Enter full name"
                autoComplete="name"
                maxLength={100}
                error={errors.fullName}
                disabled={submitting}
                required
            />

            {/* Phone */}

            <Input
                label="Mobile Number"
                name="phone"
                icon={Phone}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={form.phone}
                onChange={(event) =>
                    updateField(
                        "phone",
                        event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 10)
                    )
                }
                placeholder="10-digit mobile number"
                error={errors.phone}
                disabled={submitting}
                required
            />

            {/* Address line 1 */}

            <Input
                label="Address Line 1"
                name="addressLine1"
                value={form.addressLine1}
                onChange={(event) =>
                    updateField(
                        "addressLine1",
                        event.target.value
                    )
                }
                placeholder="House number, street, area"
                autoComplete="address-line1"
                maxLength={255}
                error={errors.addressLine1}
                disabled={submitting}
                required
            />

            {/* Address line 2 */}

            <Input
                label="Address Line 2 (Optional)"
                name="addressLine2"
                value={form.addressLine2}
                onChange={(event) =>
                    updateField(
                        "addressLine2",
                        event.target.value
                    )
                }
                placeholder="Apartment, floor, building"
                autoComplete="address-line2"
                maxLength={255}
                error={errors.addressLine2}
                disabled={submitting}
            />

            {/* Landmark */}

            <Input
                label="Landmark (Optional)"
                name="landmark"
                value={form.landmark}
                onChange={(event) =>
                    updateField(
                        "landmark",
                        event.target.value
                    )
                }
                placeholder="Nearby landmark"
                maxLength={150}
                error={errors.landmark}
                disabled={submitting}
            />

            {/* City and state */}

            <div className="grid gap-4 sm:grid-cols-2">

                <Input
                    label="City"
                    name="city"
                    value={form.city}
                    onChange={(event) =>
                        updateField(
                            "city",
                            event.target.value
                        )
                    }
                    placeholder="Enter city"
                    autoComplete="address-level2"
                    maxLength={100}
                    error={errors.city}
                    disabled={submitting}
                    required
                />

                <Input
                    label="State"
                    name="state"
                    value={form.state}
                    onChange={(event) =>
                        updateField(
                            "state",
                            event.target.value
                        )
                    }
                    placeholder="Enter state"
                    autoComplete="address-level1"
                    maxLength={100}
                    error={errors.state}
                    disabled={submitting}
                    required
                />

            </div>

            {/* PIN code */}

            <Input
                label="PIN Code"
                name="pincode"
                inputMode="numeric"
                autoComplete="postal-code"
                value={form.pincode}
                onChange={(event) =>
                    updateField(
                        "pincode",
                        event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6)
                    )
                }
                placeholder="6-digit PIN code"
                error={errors.pincode}
                disabled={submitting}
                required
            />

            {/* Default address */}

            {!isEditing && (

                <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-gray-50 p-4">

                    <input
                        type="checkbox"
                        checked={form.isDefault}
                        disabled={submitting}
                        onChange={(event) =>
                            updateField(
                                "isDefault",
                                event.target.checked
                            )
                        }
                        className="h-4 w-4 accent-orange-500"
                    />

                    <span className="text-sm font-medium text-gray-700">

                        Set as default delivery address

                    </span>

                </label>

            )}

            {/* Form actions */}

            <div className="flex gap-3 border-t border-gray-100 pt-5">

                <Button
                    type="button"
                    variant="secondary"
                    onClick={onCancel}
                    disabled={submitting}
                    className="flex-1"
                >
                    Cancel
                </Button>

                <Button
                    type="submit"
                    loading={submitting}
                    className="flex-1"
                >
                    {isEditing
                        ? "Update Address"
                        : "Save Address"}
                </Button>

            </div>

        </form>
    );
}