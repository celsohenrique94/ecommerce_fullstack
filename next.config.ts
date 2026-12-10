import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: false,
  // carregar-prompt.ts lê AGENTE.md dinamicamente via fs.readFileSync; inclui o arquivo manualmente no bundle de /api/chat.
  outputFileTracingIncludes: {
    "/api/chat": ["./src/lib/agente/AGENTE.md"],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
