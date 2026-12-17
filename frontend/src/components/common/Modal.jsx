import {
    useEffect,
    useId,
    useRef,
} from "react";

import { X } from "lucide-react";

export default function Modal({
    isOpen,
    onClose,
    title,
    children,
    size = "md",
    closeDisabled = false,
}) {
    const dialogRef = useRef(null);
    const titleId = useId();

    const sizes = {
        sm: "max-w-sm",
        md: "max-w-lg",
        lg: "max-w-2xl",
        xl: "max-w-4xl",
    };

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        }

        if (!isOpen && dialog.open) {
            dialog.close();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, [isOpen]);

    const handleClose = () => {
        if (!closeDisabled) {
            onClose();
        }
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                handleClose();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    handleClose();
                }
            }}
            className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/50 ${sizes[size] || sizes.md}`}
        >
            <div className="flex max-h-[90dvh] flex-col">

                {/* Modal header */}

                <div className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-100 px-6 py-5">

                    <h2
                        id={titleId}
                        className="text-xl font-bold text-gray-900"
                    >
                        {title}
                    </h2>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={closeDisabled}
                        aria-label="Close modal"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-40"
                    >
                        <X size={22} />
                    </button>

                </div>

                {/* Modal content */}

                <div className="overflow-y-auto p-6">

                    {children}

                </div>

            </div>
        </dialog>
    );
}