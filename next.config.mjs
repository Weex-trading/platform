/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  async rewrites() {
    return [
      { source: '/admin', destination: '/admin-panel.html' },
      { source: '/admin/', destination: '/admin-panel.html' },
    ];
  },
};
export default nextConfig;
