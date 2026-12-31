import type { NextConfig } from "next";

// File names in public/fonts hold a content hash (app/fonts.css).
const FONT_CACHE = {
  source: '/fonts/:file*',
  headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
};

const nextConfig: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  // /api/mcp is documented as a programmatic API for external consumers.
  // Without this, a browser-based client on another origin (e.g. a
  // DevHub-style Playground) can't read the response even though the
  // route itself works — see bookchaowalit-devhub-frontend's PRODUCT.md
  // for the CORS chain this pattern was first found fixing.
  async headers() {
    return [
      FONT_CACHE,
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Only our own sites may show this app in a frame.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com" },
        ],
      },
      {
        source: '/api/mcp',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
      // Stored documents as bytes: sandboxed. This rule comes after the one for every path, which would otherwise
      // replace the route's own policy.
      {
        source: '/private/raw/:path*',
        headers: [{ key: 'Content-Security-Policy', value: "sandbox; frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com" }],
      },
      // The private shelf (SPEC-002) is owner-only: never cached, never indexed, 404s included.
      ...['/private', '/private/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
    ];
  },
  // wiki.bookchaowalit.com was merged into this site on 2026-11-03; its domain points here
  // and every old URL lands on the matching knowledge entry (or the home index).
  async redirects() {
    const wiki = [{ type: 'host' as const, value: 'wiki.bookchaowalit.com' }];
    return [
      // The old per-app portfolio list now lives on the main site (permanent: Next answers 308).
      { source: '/more-projects', destination: 'https://bookchaowalit.com/', permanent: true },
      { source: '/wiki/:slug', has: wiki, destination: 'https://knowledgehub.bookchaowalit.com/knowledge/:slug', permanent: true },
      { source: '/:path*', has: wiki, destination: 'https://knowledgehub.bookchaowalit.com/', permanent: true },
    ];
  },
};

export default nextConfig;
