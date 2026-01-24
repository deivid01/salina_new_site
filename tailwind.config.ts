import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./app/**/*.{ts,tsx}",
        "./components/**/*.{ts,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: "#284C97",
                secondary: "#1DAAE7",
                accent: "#E02D30",
            },
        },
    },
    plugins: [],
};
export default config;
