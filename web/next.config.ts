import type { NextConfig } from 'next';
const dev = process.env.NODE_ENV !== 'production';
const outside = 'https://bsc-testnet-rpc.publicnode.com https://data-seed-prebsc-1-s1.bnbchain.org:8545';
const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: [
    "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", `connect-src 'self' ${outside}${dev ? ' ws://localhost:4340' : ''}`, "worker-src 'self'",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ') },
];
const config: NextConfig = {
  distDir: process.env.STF_DIST || '.next',
  serverExternalPackages: ['@primuslabs/zktls-core-sdk'],
  poweredByHeader: false,
  devIndicators: false,
  headers: async () => [{ source: '/:path*', headers }],
};
export default config;
