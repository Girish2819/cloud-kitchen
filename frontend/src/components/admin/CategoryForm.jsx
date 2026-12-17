import { useState } from "react";

import {
    Layers,
    Image,
    Hash,
    Save,
    AlertCircle,
} from "lucide-react";

import Input from "../common/Input.jsx";
import Button from "../common/Button.jsx";

function getInitialValues(category) {

    return {
        name: category?.name || "",
        description: category?.description || "",
        imageUrl: category?.image_url || "",
        displayOrder: String(
            category?.display_order ?? 0
        ),
    };
}

function validateForm(values) {

    const errors = {};

    const name = values.name.trim();

    if (name.length < 2 || name.length > 100) {

        errors.name =
            "Category name must contain 2–100 characters.";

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
                "Enter a valid category name.";
        }
    }

    if (values.description.trim().length > 1000) {

        errors.description =
            "Description cannot exceed 1000 characters.";

    }

    if (values.imageUrl.trim()) {

        try {

            const url = new URL(
                values.imageUrl.trim()
            );

            if (
                !["http:", "https:"].includes(
                    url.protocol
                )
            ) {
                throw new Error("Invalid protocol");
            }

        } catch {

            errors.imageUrl =
                "Enter a valid HTTP or HTTPS image URL.";

        }
    }

    const displayOrder = Number(
        values.displayOrder
    );

    if (
        !values.displayOrder.trim() ||
        !Number.isInteger(displayOrder) ||
        displayOrder < 0 ||
        displayOrder > 2147483647
    ) {

        errors.displayOrder =
            "Enter a valid non-negative integer.";

    }

    return errors;
}

export default function CategoryForm({
    category = null,
    onSubmit,
    onCancel,
    submitting = false,
}) {

    const [values, setValues] = useState(
        () => getInitialValues(category)
    );

    const [errors, setErrors] =
        useState({});

    const [formError, setFormError] =
        useState("");

    const isEditing = Boolean(category);

    const handleChange = (event) => {

        const { name, value } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));

        setFormError("");
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submitting) return;

        const validationErrors =
            validateForm(values);

        setErrors(validationErrors);

        if (
            Object.keys(validationErrors).length > 0
        ) {
            return;
        }

        setFormError("");

        const payload = {
            name: values.name.trim(),

            description:
                values.description.trim() || null,

            imageUrl:
                values.imageUrl.trim() || null,

            displayOrder:
                Number(values.displayOrder),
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
                "Unable to save category."
            );
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5"
        >

            {/* Form error */}

            {formError && (

                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >

                    <AlertCircle
                        size={18}
                        className="shrink-0"
                    />

                    {formError}

                </div>

            )}

            {/* Category name */}

            <Input
                label="Category Name *"
                name="name"
                value={values.name}
                onChange={handleChange}
                error={errors.name}
                icon={Layers}
                placeholder="e.g. Desserts"
                maxLength={100}
                disabled={submitting}
                required
            />

            {/* Description */}

            <div>

                <label
                    htmlFor="category-description"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                >
                    Description
                </label>

                <textarea
                    id="category-description"
                    name="description"
                    value={values.description}
                    onChange={handleChange}
                    placeholder="Enter category description..."
                    rows={4}
                    maxLength={1000}
                    disabled={submitting}
                    aria-invalid={Boolean(
                        errors.description
                    )}
                    className={`w-full resize-y rounded-xl border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-orange-100 ${
                        errors.description
                            ? "border-red-500"
                            : "border-gray-200 focus:border-primary"
                    }`}
                />

                <div className="mt-1 flex justify-between gap-3">

                    <p className="text-xs text-red-600">
                        {errors.description}
                    </p>

                    <p className="text-xs text-gray-400">
                        {values.description.length}/1000
                    </p>

                </div>

            </div>

            {/* Image URL */}

            <Input
                label="Image URL"
                name="imageUrl"
                type="url"
                value={values.imageUrl}
                onChange={handleChange}
                error={errors.imageUrl}
                icon={Image}
                placeholder="https://example.com/image.jpg"
                disabled={submitting}
            />

            <p className="text-xs text-gray-500">
                Optional. Provide a publicly accessible
                image URL for this category.
            </p>

            {/* Display order */}

            <Input
                label="Display Order"
                name="displayOrder"
                type="number"
                value={values.displayOrder}
                onChange={handleChange}
                error={errors.displayOrder}
                icon={Hash}
                min={0}
                max={2147483647}
                step={1}
                disabled={submitting}
                required
            />

            <p className="text-xs text-gray-500">
                Categories with lower display order
                values appear first.
            </p>

            {/* Form actions */}

            <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">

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

                    <Save size={17} />

                    {isEditing
                        ? "Save Changes"
                        : "Create Category"}

                </Button>

            </div>

        </form>
    );
}