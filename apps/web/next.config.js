/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  // /og reads its fonts at request time, which file tracing cannot see.
  outputFileTracingIncludes: { "/og": ["./assets/fonts/og/*"] },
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
      // The preview card is for link unfurlers, not search results.
      {
        source: "/og",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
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
