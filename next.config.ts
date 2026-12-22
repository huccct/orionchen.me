import { withContentCollections } from '@content-collections/next'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: {
    root: import.meta.dirname,
  },
  async redirects() {
    return [
      { source: '/blog/nestjs-mental-model', destination: '/learning/nestjs', permanent: true },
      { source: '/projects', destination: '/', permanent: false },
      { source: '/works/:path*', destination: '/', permanent: false },
      { source: '/en/works/:path*', destination: '/en', permanent: false },
      { source: '/resume', destination: '/about', permanent: true },
    ]
  },
}

export default withContentCollections(nextConfig)
