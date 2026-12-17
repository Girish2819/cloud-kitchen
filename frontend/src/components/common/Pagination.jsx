import {
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

export default function Pagination({
    page = 1,
    totalPages = 1,
    onPageChange,
    disabled = false,
}) {
    if (totalPages <= 1) {
        return null;
    }

    return (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">

            <button
                type="button"
                disabled={disabled || page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-40"
            >
                <ChevronLeft size={18} />
                Previous
            </button>

            <span className="text-sm font-medium text-gray-600">
                Page {page} of {totalPages}
            </span>

            <button
                type="button"
                disabled={disabled || page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:opacity-40"
            >
                Next
                <ChevronRight size={18} />
            </button>

        </div>
    );
}