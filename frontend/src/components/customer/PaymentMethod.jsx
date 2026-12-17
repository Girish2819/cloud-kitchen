import {
    Wallet,
    Banknote,
    Smartphone,
    CreditCard,
    ShieldCheck,
    CheckCircle2,
} from "lucide-react";

const PAYMENT_METHODS = [
    {
        value: "cod",
        label: "Cash on Delivery",
        description: "Pay when your order arrives.",
        icon: Banknote,
        available: true,
    },
    {
        value: "upi",
        label: "UPI Payment",
        description: "Pay using your preferred UPI app.",
        icon: Smartphone,
        available: false,
    },
    {
        value: "card",
        label: "Credit / Debit Card",
        description: "Pay securely using your card.",
        icon: CreditCard,
        available: false,
    },
];

export default function PaymentMethod({
    selectedMethod = "cod",
    onChange,
    disabled = false,
}) {
    return (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

            {/* Section header */}

            <div className="mb-6 flex items-center gap-3">

                <div className="rounded-xl bg-primary-light p-3 text-primary">

                    <Wallet size={23} />

                </div>

                <div>

                    <h2 className="text-xl font-bold text-gray-900">

                        Payment Method

                    </h2>

                    <p className="mt-1 text-sm text-gray-500">

                        Choose how you want to pay.

                    </p>

                </div>

            </div>

            {/* Payment options */}

            <div className="space-y-3">

                {PAYMENT_METHODS.map((method) => {

                    const Icon = method.icon;

                    const selected =
                        selectedMethod === method.value;

                    return (

                        <button
                            key={method.value}
                            type="button"
                            disabled={
                                disabled || !method.available
                            }
                            aria-pressed={selected}
                            onClick={() =>
                                onChange(method.value)
                            }
                            className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                                !method.available
                                    ? "border-gray-100 bg-gray-50 opacity-60"
                                    : selected
                                        ? "border-primary bg-primary-light ring-1 ring-primary"
                                        : "border-gray-200 hover:border-primary"
                            }`}
                        >

                            <div className={`rounded-xl p-3 ${
                                selected
                                    ? "bg-white text-primary"
                                    : "bg-gray-100 text-gray-500"
                            }`}>

                                <Icon size={23} />

                            </div>

                            <div className="min-w-0 flex-1">

                                <p className="font-bold text-gray-900">

                                    {method.label}

                                </p>

                                <p className="mt-1 text-xs text-gray-500 sm:text-sm">

                                    {method.description}

                                </p>

                            </div>

                            {!method.available ? (

                                <span className="shrink-0 rounded-full bg-gray-200 px-2 py-1 text-xs font-medium text-gray-600">

                                    Coming Soon

                                </span>

                            ) : selected ? (

                                <CheckCircle2
                                    size={23}
                                    className="shrink-0 text-primary"
                                />

                            ) : (

                                <span className="h-5 w-5 shrink-0 rounded-full border border-gray-300" />

                            )}

                        </button>

                    );

                })}

            </div>

            {/* Payment information */}

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-700">

                <ShieldCheck
                    size={20}
                    className="shrink-0"
                />

                <p>

                    No advance payment required for Cash on
                    Delivery. Pay when you receive your order.

                </p>

            </div>

        </section>
    );
}