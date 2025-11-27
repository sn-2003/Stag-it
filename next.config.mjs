/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Enable image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    // Allow specific remote domains (helps older Next versions and explicit domain checks)
    domains: ['enywdskcozlqvaxnupiy.supabase.co', 'images.unsplash.com', 'images.pexels.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'enywdskcozlqvaxnupiy.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      // Allow common free image hosts (Unsplash, Pexels) for landing assets
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Performance optimizations
  experimental: {
    serverActions: {
      allowDynamic: ['pg-sdk-node'],
    },
    // Enable optimizePackageImports for better tree shaking
    optimizePackageImports: ['lucide-react', '@radix-ui/react-*', 'framer-motion'],
  },
  // Enable compression
  compress: true,
  // Skip auth check during build
  webpack: (config, { isServer, dev }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        net: false,
        tls: false,
        dns: false,
        fs: false,
        child_process: false,
      };
    }
    
    // Bundle analysis - only in development or when explicitly enabled
    if (process.env.ANALYZE === 'true' && !dev) {
      try {
        const { BundleAnalyzerPlugin } = require('@next/bundle-analyzer');
        config.plugins.push(
          new BundleAnalyzerPlugin({
            enabled: true,
          })
        );
      } catch (error) {
        console.warn('Bundle analyzer not available:', error.message);
      }
    }
    
    return config;
  },
}

export default nextConfig
