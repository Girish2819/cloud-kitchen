import {
    User,
    Mail,
    Phone,
    MapPin,
    CalendarDays,
    MessageSquare,
} from "lucide-react";

import formatDateTime from "../../utils/formatDate.js";

function InformationRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3">

            <Icon
                size={18}
                className="mt-1 shrink-0 text-gray-400"
            />

            <div className="min-w-0">

                <p className="text-xs text-gray-500">
                    {label}
                </p>

                <p className="mt-1 break-words text-sm font-medium text-gray-900">
                    {value || "—"}
                </p>

            </div>

        </div>
    );
}

export default function AdminOrderInformation({ order }) {

    const address = order.delivery_address || {};

    const addressText = [
        address.address_line1,
        address.address_line2,
        address.landmark,
        address.city,
        address.state,
        address.pincode,
    ].filter(Boolean).join(", ");

    return (
        <div className="grid gap-5 lg:grid-cols-2">

            {/* Customer information */}

            <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                    <User
                        size={21}
                        className="text-primary"
                    />

                    Customer Information

                </h2>

                <InformationRow
                    icon={User}
                    label="Customer Name"
                    value={
                        order.customer_name ||
                        address.full_name
                    }
                />

                <InformationRow
                    icon={Mail}
                    label="Email Address"
                    value={order.customer_email}
                />

                <InformationRow
                    icon={Phone}
                    label="Phone Number"
                    value={
                        order.customer_phone ||
                        address.phone
                    }
                />

                <InformationRow
                    icon={CalendarDays}
                    label="Order Placed At"
                    value={formatDateTime(order.created_at)}
                />

            </section>

            {/* Delivery address */}

            <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">

                    <MapPin
                        size={21}
                        className="text-primary"
                    />

                    Delivery Address

                </h2>

                <InformationRow
                    icon={User}
                    label="Recipient"
                    value={address.full_name}
                />

                <InformationRow
                    icon={Phone}
                    label="Delivery Contact"
                    value={address.phone}
                />

                <InformationRow
                    icon={MapPin}
                    label="Complete Address"
                    value={addressText}
                />

                {order.customer_note && (

                    <InformationRow
                        icon={MessageSquare}
                        label="Customer Instructions"
                        value={order.customer_note}
                    />

                )}

            </section>

        </div>
    );
}