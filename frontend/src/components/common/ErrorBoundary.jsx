import { Component } from "react";

import {
    AlertTriangle,
    RefreshCw,
    Home,
} from "lucide-react";


export default class ErrorBoundary extends Component {

    constructor(props) {

        super(props);

        this.state = {
            hasError: false,
            error: null,
        };

    }


    static getDerivedStateFromError(error) {

        return {
            hasError: true,
            error,
        };

    }


    componentDidCatch(error, errorInfo) {

        if (import.meta.env.DEV) {

            console.error(
                "React Error Boundary:",
                error,
                errorInfo
            );

        }

    }


    handleReload = () => {

        window.location.reload();

    };


    handleGoHome = () => {

        window.location.assign("/");

    };


    render() {

        if (!this.state.hasError) {

            return this.props.children;

        }


        return (

            <div
                role="alert"
                className="flex min-h-[60vh] items-center justify-center bg-gray-50 p-6"
            >

                <div className="w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm">

                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-50">

                        <AlertTriangle
                            size={38}
                            className="text-orange-500"
                        />

                    </div>


                    <h1 className="mt-6 text-2xl font-bold text-gray-900">

                        Something went wrong

                    </h1>


                    <p className="mt-3 text-sm leading-relaxed text-gray-500">

                        An unexpected error occurred while
                        loading this page. Please reload
                        the page or return to the homepage.

                    </p>


                    {import.meta.env.DEV &&
                        this.state.error && (

                        <div className="mt-5 break-all rounded-xl bg-red-50 p-4 text-left text-xs text-red-700">

                            {this.state.error.message}

                        </div>

                    )}


                    <div className="mt-8 flex flex-wrap justify-center gap-3">

                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
                        >

                            <RefreshCw size={17} />

                            Reload Page

                        </button>


                        <button
                            type="button"
                            onClick={this.handleGoHome}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >

                            <Home size={17} />

                            Go Home

                        </button>

                    </div>

                </div>

            </div>

        );

    }

}