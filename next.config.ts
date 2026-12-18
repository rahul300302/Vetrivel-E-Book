import type { NextConfig } from 'next';

let supabaseHost: string | undefined;
try { if (process.env.NEXT_PUBLIC_SUPABASE_URL) supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname; } catch { supabaseHost = undefined; }

const config: NextConfig = {
	poweredByHeader: false,
	distDir: process.env.NEXT_DIST_DIR || '.next',
	images: {
		formats: ['image/avif', 'image/webp'],
		deviceSizes: [320, 360, 390, 430, 640, 750, 828, 1080, 1200, 1920],
		imageSizes: [64, 96, 128, 160, 192, 256, 384],
		...(supabaseHost ? { remotePatterns: [{ protocol: 'https' as const, hostname: supabaseHost, pathname: '/storage/v1/object/public/covers/**' }, { protocol: 'https' as const, hostname: supabaseHost, pathname: '/storage/v1/object/public/site-assets/**' }] } : {}),
	},
};
export default config;
