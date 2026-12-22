import type {NextConfig} from 'next';
import path from 'node:path';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  turbopack: {
    // the demos are the platform's own components, so the workspace root is the repository
    root: path.join(__dirname, '..'),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css'
      }
    }
  },
  // on its own, the demo site leads back to the platform for everything that is not a demo
  env: {
    NEXT_PUBLIC_SITE_URL: 'https://qfs-platform.vercel.app'
  }
};

export default withNextIntl(nextConfig);
