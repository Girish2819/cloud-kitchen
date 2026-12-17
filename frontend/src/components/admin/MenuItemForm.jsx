import { useState } from "react";

import {
    Utensils,
    IndianRupee,
    Clock,
    Image,
    Save,
    AlertCircle,
    Leaf,
    Star,
    CheckCircle2,
} from "lucide-react";

import Input from "../common/Input.jsx";
import Button from "../common/Button.jsx";

import formatCurrency from "../../utils/formatCurrency.js";

// ==============================
// Initial form values
// ==============================

function getInitialValues(item) {

    return {
        name: item?.name || "",

        categoryId: String(
            item?.category_id || ""
        ),

        description:
            item?.description || "",

        price:
            String(item?.price ?? ""),

        discountPrice:
            String(item?.discount_price ?? ""),

        imageUrl:
            item?.image_url || "",

        preparationTime:
            String(item?.preparation_time ?? 30),

        isVeg:
            item?.is_veg ?? true,

        isAvailable:
            item?.is_available ?? true,

        isFeatured:
            item?.is_featured ?? false,
    };
}

// ==============================
// Price validation
// ==============================

function isValidPrice(value) {

    const text = String(value).trim();

    return (
        /^\d{1,8}(\.\d{1,2})?$/.test(text) &&
        Number(text) > 0
    );
}

// ==============================
// Image URL validation
// ==============================

function isValidImageUrl(value) {

    if (!value.trim()) return true;

    try {

        const url = new URL(value.trim());

        return ["http:", "https:"].includes(
            url.protocol
        );

    } catch {

        return false;

    }
}

// ==============================
// Form validation
// ==============================

function validateForm(values, categories) {

    const errors = {};

    const name = values.name.trim();

    if (name.length < 2 || name.length > 100) {

        errors.name =
            "Food name must contain 2–100 characters.";

    } else {

        const slug = name
            .toLowerCase()
            .replace(/&/g, " and ")
            .replace(/[^a-z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "");

        if (!slug) {

            errors.name =
                "Enter a valid food name.";

        }
    }

    const selectedCategory = categories.find(
        (category) =>
            String(category.id) === values.categoryId
    );

    if (!selectedCategory) {

        errors.categoryId =
            "Please select a category.";

    } else if (!selectedCategory.is_active) {

        errors.categoryId =
            "Please select an active category.";

    }

    if (values.description.trim().length > 2000) {

        errors.description =
            "Description cannot exceed 2000 characters.";

    }

    if (!isValidPrice(values.price)) {

        errors.price =
            "Enter a positive price with up to 2 decimal places.";

    }

    if (values.discountPrice.trim()) {

        if (!isValidPrice(values.discountPrice)) {

            errors.discountPrice =
                "Enter a valid positive discount price.";

        } else if (
            Number(values.discountPrice) >=
            Number(values.price)
        ) {

            errors.discountPrice =
                "Discount price must be lower than original price.";

        }
    }

    if (!isValidImageUrl(values.imageUrl)) {

        errors.imageUrl =
            "Enter a valid HTTP or HTTPS image URL.";

    }

    const preparationTime = Number(
        values.preparationTime
    );

    if (
        !Number.isInteger(preparationTime) ||
        preparationTime < 1 ||
        preparationTime > 1440
    ) {

        errors.preparationTime =
            "Preparation time must be between 1 and 1440 minutes.";

    }

    return errors;
}

// ==============================
// Menu item form
// ==============================

export default function MenuItemForm({
    item = null,
    categories = [],
    onSubmit,
    onCancel,
    submitting = false,
}) {

    const [values, setValues] = useState(
        () => getInitialValues(item)
    );

    const [errors, setErrors] =
        useState({});

    const [formError, setFormError] =
        useState("");

    const [imageFailed, setImageFailed] =
        useState(false);

    const isEditing = Boolean(item);

    // ==============================
    // Input changes
    // ==============================

    const handleChange = (event) => {

        const {
            name,
            value,
            type,
            checked,
        } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]:
                type === "checkbox"
                    ? checked
                    : value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));

        setFormError("");

        if (name === "imageUrl") {
            setImageFailed(false);
        }
    };

    // ==============================
    // Discount calculation
    // ==============================

    const originalPrice =
        Number(values.price);

    const discountPrice =
        Number(values.discountPrice);

    const hasValidDiscount =
        isValidPrice(values.price) &&
        isValidPrice(values.discountPrice) &&
        discountPrice < originalPrice;

    const sellingPrice = hasValidDiscount
        ? discountPrice
        : originalPrice;

    const savings = hasValidDiscount
        ? originalPrice - discountPrice
        : 0;

    const discountPercentage = hasValidDiscount
        ? savings / originalPrice * 100
        : 0;

    // ==============================
    // Submit form
    // ==============================

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submitting) return;

        const validationErrors =
            validateForm(values, categories);

        setErrors(validationErrors);

        if (
            Object.keys(validationErrors).length > 0
        ) {
            return;
        }

        setFormError("");

        const payload = {

            name:
                values.name.trim(),

            categoryId:
                values.categoryId,

            description:
                values.description.trim() || null,

            price:
                values.price.trim(),

            discountPrice:
                values.discountPrice.trim() || null,

            imageUrl:
                values.imageUrl.trim() || null,

            preparationTime:
                Number(values.preparationTime),

            isVeg:
                values.isVeg,

            isAvailable:
                values.isAvailable,

            isFeatured:
                values.isFeatured,
        };

        try {

            await onSubmit(payload);

        } catch (err) {

            const response = err.response?.data;

            if (Array.isArray(response?.errors)) {

                const backendErrors = {};

                for (const item of response.errors) {

                    if (item.field) {

                        backendErrors[item.field] =
                            item.message || item.msg;

                    }
                }

                setErrors(backendErrors);
            }

            setFormError(
                response?.message ||
                err.message ||
                "Unable to save food item."
            );
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-6"
        >

            {/* Form error */}

            {formError && (

                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle
                        size={20}
                        className="shrink-0"
                    />

                    {formError}

                </div>

            )}

            {/* Basic information */}

            <section className="space-y-4">

                <h3 className="font-bold text-gray-900">
                    Basic Information
                </h3>

                <Input
                    label="Food Name *"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    error={errors.name}
                    icon={Utensils}
                    placeholder="e.g. Chocolate Cake"
                    maxLength={100}
                    disabled={submitting}
                    required
                />

                {/* Category selection */}

                <div>

                    <label
                        htmlFor="menu-category"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                        Category *
                    </label>

                    <select
                        id="menu-category"
                        name="categoryId"
                        value={values.categoryId}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                        aria-invalid={Boolean(errors.categoryId)}
                        className={`w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none ${
                            errors.categoryId
                                ? "border-red-500"
                                : "border-gray-200 focus:border-primary"
                        }`}
                    >

                        <option value="">
                            Select a category
                        </option>

                        {categories.map((category) => (

                            <option
                                key={category.id}
                                value={category.id}
                                disabled={!category.is_active}
                            >

                                {category.name}

                                {!category.is_active
                                    ? " (Inactive)"
                                    : ""}

                            </option>

                        ))}

                    </select>

                    {errors.categoryId && (

                        <p className="mt-1 text-xs text-red-600">
                            {errors.categoryId}
                        </p>

                    )}

                </div>

                {/* Description */}

                <div>

                    <label
                        htmlFor="menu-description"
                        className="mb-2 block text-sm font-semibold text-gray-700"
                    >
                        Description
                    </label>

                    <textarea
                        id="menu-description"
                        name="description"
                        value={values.description}
                        onChange={handleChange}
                        rows={4}
                        maxLength={2000}
                        disabled={submitting}
                        placeholder="Describe the food item..."
                        aria-invalid={Boolean(errors.description)}
                        className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-primary"
                    />

                    <div className="mt-1 flex justify-between">

                        <p className="text-xs text-red-600">
                            {errors.description}
                        </p>

                        <p className="text-xs text-gray-400">
                            {values.description.length}/2000
                        </p>

                    </div>

                </div>

            </section>

            {/* Pricing */}

            <section className="space-y-4 border-t border-gray-100 pt-5">

                <h3 className="font-bold text-gray-900">
                    Pricing
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">

                    <Input
                        label="Original Price (₹) *"
                        name="price"
                        type="number"
                        value={values.price}
                        onChange={handleChange}
                        error={errors.price}
                        icon={IndianRupee}
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        placeholder="299.00"
                        disabled={submitting}
                        required
                    />

                    <Input
                        label="Discount Price (₹)"
                        name="discountPrice"
                        type="number"
                        value={values.discountPrice}
                        onChange={handleChange}
                        error={errors.discountPrice}
                        icon={IndianRupee}
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        placeholder="249.00"
                        disabled={submitting}
                    />

                </div>

                {/* Discount preview */}

                {isValidPrice(values.price) && (

                    <div className="grid grid-cols-2 gap-4 rounded-xl bg-orange-50 p-4 sm:grid-cols-3">

                        <div>

                            <p className="text-xs text-gray-600">
                                Selling Price
                            </p>

                            <p className="mt-1 text-lg font-bold text-primary">
                                {formatCurrency(sellingPrice)}
                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-600">
                                Customer Saves
                            </p>

                            <p className="mt-1 text-lg font-bold text-green-600">
                                {formatCurrency(savings)}
                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-gray-600">
                                Discount
                            </p>

                            <p className="mt-1 text-lg font-bold text-green-600">
                                {discountPercentage.toFixed(1)}%
                            </p>

                        </div>

                    </div>

                )}

                {values.discountPrice.trim() &&
                    !hasValidDiscount && (

                    <p className="text-xs text-red-600">

                        Discount price must be positive
                        and lower than the original price.

                    </p>

                )}

            </section>

            {/* Preparation time */}

            <section className="space-y-4 border-t border-gray-100 pt-5">

                <h3 className="font-bold text-gray-900">
                    Preparation Details
                </h3>

                <Input
                    label="Preparation Time (minutes) *"
                    name="preparationTime"
                    type="number"
                    value={values.preparationTime}
                    onChange={handleChange}
                    error={errors.preparationTime}
                    icon={Clock}
                    min={1}
                    max={1440}
                    step={1}
                    disabled={submitting}
                    required
                />

            </section>

            {/* Image */}

            <section className="space-y-4 border-t border-gray-100 pt-5">

                <h3 className="font-bold text-gray-900">
                    Food Image
                </h3>

                <Input
                    label="Image URL"
                    name="imageUrl"
                    type="url"
                    value={values.imageUrl}
                    onChange={handleChange}
                    error={errors.imageUrl}
                    icon={Image}
                    placeholder="https://example.com/food.jpg"
                    disabled={submitting}
                />

                {/* Image preview */}

                <div className="flex h-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">

                    {values.imageUrl.trim() &&
                        isValidImageUrl(values.imageUrl) &&
                        !imageFailed ? (

                        <img
                            key={values.imageUrl}
                            src={values.imageUrl.trim()}
                            alt="Food preview"
                            className="h-full w-full object-contain"
                            onError={() => setImageFailed(true)}
                        />

                    ) : (

                        <div className="text-center text-gray-400">

                            <Image
                                size={38}
                                className="mx-auto mb-3"
                            />

                            <p className="text-sm">

                                {imageFailed
                                    ? "Unable to load image"
                                    : "Food image preview"}

                            </p>

                        </div>

                    )}

                </div>

            </section>

            {/* Food settings */}

            <section className="space-y-3 border-t border-gray-100 pt-5">

                <h3 className="font-bold text-gray-900">
                    Food Settings
                </h3>

                {/* Vegetarian */}

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">

                    <div className="flex items-center gap-3">

                        <Leaf
                            size={22}
                            className="text-green-600"
                        />

                        <div>

                            <p className="text-sm font-semibold text-gray-900">
                                Vegetarian
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                Uncheck for non-vegetarian food
                            </p>

                        </div>

                    </div>

                    <input
                        type="checkbox"
                        name="isVeg"
                        checked={values.isVeg}
                        onChange={handleChange}
                        disabled={submitting}
                        className="h-5 w-5 accent-green-600"
                    />

                </label>

                {/* Availability */}

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">

                    <div className="flex items-center gap-3">

                        <CheckCircle2
                            size={22}
                            className="text-blue-600"
                        />

                        <div>

                            <p className="text-sm font-semibold text-gray-900">
                                Available for Ordering
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                Customers can order this food
                                when its category is active
                            </p>

                        </div>

                    </div>

                    <input
                        type="checkbox"
                        name="isAvailable"
                        checked={values.isAvailable}
                        onChange={handleChange}
                        disabled={submitting}
                        className="h-5 w-5 accent-orange-500"
                    />

                </label>

                {/* Featured */}

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">

                    <div className="flex items-center gap-3">

                        <Star
                            size={22}
                            className="text-yellow-500"
                        />

                        <div>

                            <p className="text-sm font-semibold text-gray-900">
                                Featured Food
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                Highlight on the customer homepage
                                when available
                            </p>

                        </div>

                    </div>

                    <input
                        type="checkbox"
                        name="isFeatured"
                        checked={values.isFeatured}
                        onChange={handleChange}
                        disabled={submitting}
                        className="h-5 w-5 accent-yellow-500"
                    />

                </label>

            </section>

            {/* Form actions */}

            <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-5">

                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={submitting}
                >
                    Cancel
                </Button>

                <Button
                    type="submit"
                    loading={submitting}
                >

                    <Save size={18} />

                    {isEditing
                        ? "Save Changes"
                        : "Create Food Item"}

                </Button>

            </div>

        </form>
    );
}