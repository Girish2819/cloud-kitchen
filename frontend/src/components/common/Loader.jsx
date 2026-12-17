import { LoaderCircle } from "lucide-react";

export default function Loader({
    message = "Loading...",
    fullScreen = false,
}) {

    return (

        <div
            role="status"
            className={`
                flex flex-col items-center
                justify-center gap-4
                ${fullScreen
                    ? "min-h-screen"
                    : "py-16"}
            `}
        >

            <LoaderCircle
                size={40}
                className="animate-spin text-primary"
            />

            <p className="text-sm font-medium text-gray-500">

                {message}

            </p>

        </div>

    );

}