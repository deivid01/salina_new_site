/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    experimental: {
        turbo: {
            resolveAlias: {
                canvas: false,
            },
        },
    },
    webpack: (config) => {
        config.resolve.alias = {
            ...(config.resolve.alias || {}),
            canvas: false,
        };
        return config;
    },
}

module.exports = nextConfig;
