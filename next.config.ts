import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // the demo became the backtest lab (/learn/lab); its old address leads there
      { source: "/demo", destination: "/learn/lab", permanent: false },
      { source: "/:locale(zh|en)/demo", destination: "/:locale/learn/lab", permanent: false },
    ];
  },
};

export default withNextIntl(nextConfig);
