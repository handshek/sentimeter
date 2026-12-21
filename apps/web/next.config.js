/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  async redirects() {
    return [
      // The design system used to live under the component docs.
      {
        source: "/components/design-system",
        destination: "/design-system",
        permanent: false,
      },
      // Blocks were renamed Patterns: they're uses of the components, not
      // separate building blocks.
      {
        source: "/components/blocks/:path*",
        destination: "/components/patterns/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Block and toast previews frame the site's own pages; nothing else may.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
