/**
 * API_PROXY_TARGET berilsa (masalan, http://localhost:4000), /api/* so'rovlari backendga proksi qilinadi.
 * Shunda frontend va backend bitta manzildan ishlaydi (NEXT_PUBLIC_API_URL=/).
 * @type {import('next').NextConfig}
 */
const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    if (!apiProxyTarget) return [];
    return [{ source: '/api/:path*', destination: `${apiProxyTarget}/api/:path*` }];
  },
};

export default nextConfig;
