import {
    Layers,
    Pencil,
    Trash2,
    ToggleLeft,
    ToggleRight,
} from "lucide-react";

import CategoryStatusBadge from "../common/CategoryStatusBadge.jsx";
import Loader from "../common/Loader.jsx";

import {
    formatDateTime,
} from "../../utils/formatDate.js";

export default function CategoryTable({
    categories = [],
    loading = false,
    disabled = false,
    onEdit,
    onToggleStatus,
    onDelete,
}) {
    return (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-gray-100 p-5">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <Layers
                        size={22}
                        className="text-primary"
                    />
                    Categories
                </h2>

                <span className="text-sm text-gray-500">
                    {categories.length} categories
                </span>

            </div>

            {loading ? (

                <div className="p-12">
                    <Loader message="Loading categories..." />
                </div>

            ) : categories.length === 0 ? (

                <div className="flex flex-col items-center gap-3 p-12 text-gray-400">

                    <Layers size={44} />

                    <p>No categories found.</p>

                </div>

            ) : (

                <div className="overflow-x-auto">

                    <table className="w-full min-w-[900px] text-left">

                        <thead className="bg-gray-50">

                            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">

                                <th className="px-5 py-4">Category</th>
                                <th className="px-5 py-4">Slug</th>
                                <th className="px-5 py-4">Display Order</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Created At</th>
                                <th className="px-5 py-4">Actions</th>

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {categories.map((category) => (

                                <tr
                                    key={category.id}
                                    className="transition hover:bg-gray-50"
                                >

                                    <td className="px-5 py-4">

                                        <div className="flex items-center gap-3">

                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-50 text-primary">

                                                {category.image_url ? (

                                                    <img
                                                        src={category.image_url}
                                                        alt={category.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover"
                                                        onError={(event) => {
                                                            event.currentTarget.style.display = "none";
                                                        }}
                                                    />

                                                ) : (

                                                    <Layers size={23} />

                                                )}

                                            </div>

                                            <div className="min-w-0">

                                                <p className="font-semibold text-gray-900">
                                                    {category.name}
                                                </p>

                                                <p
                                                    title={category.description || ""}
                                                    className="mt-1 max-w-52 truncate text-xs text-gray-500"
                                                >
                                                    {category.description || "No description"}
                                                </p>

                                            </div>

                                        </div>

                                    </td>

                                    <td className="px-5 py-4 text-sm text-gray-600">
                                        {category.slug}
                                    </td>

                                    <td className="px-5 py-4 text-sm font-semibold text-gray-700">
                                        {category.display_order}
                                    </td>

                                    <td className="px-5 py-4">

                                        <CategoryStatusBadge
                                            isActive={category.is_active}
                                        />

                                    </td>

                                    <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-500">

                                        {formatDateTime(category.created_at)}

                                    </td>

                                    <td className="px-5 py-4">

                                        <div className="flex items-center gap-2">

                                            <button
                                                type="button"
                                                title="Edit category"
                                                aria-label={`Edit ${category.name}`}
                                                disabled={disabled}
                                                onClick={() => onEdit(category)}
                                                className="rounded-lg bg-blue-50 p-2.5 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                                            >
                                                <Pencil size={17} />
                                            </button>

                                            <button
                                                type="button"
                                                title={category.is_active ? "Deactivate" : "Activate"}
                                                aria-label={`${category.is_active ? "Deactivate" : "Activate"} ${category.name}`}
                                                disabled={disabled}
                                                onClick={() => onToggleStatus(category)}
                                                className={`rounded-lg p-2.5 disabled:opacity-50 ${
                                                    category.is_active
                                                        ? "bg-green-50 text-green-600 hover:bg-green-100"
                                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                                }`}
                                            >

                                                {category.is_active ? (
                                                    <ToggleRight size={19} />
                                                ) : (
                                                    <ToggleLeft size={19} />
                                                )}

                                            </button>

                                            <button
                                                type="button"
                                                title="Delete category"
                                                aria-label={`Delete ${category.name}`}
                                                disabled={disabled}
                                                onClick={() => onDelete(category)}
                                                className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                                            >
                                                <Trash2 size={17} />
                                            </button>

                                        </div>

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </section>
    );
}