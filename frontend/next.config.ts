import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  ...(process.env.NEXT_WATCH_POLLING === 'true' ? { watchOptions: { pollIntervalMs: 1000 } } : {}),
}

export default nextConfig
