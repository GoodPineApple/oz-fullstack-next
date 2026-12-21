import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 응답 머리에 X-Powered-By: Next.js를 넣지 않음 — 수업의 app.disable('x-powered-by')와 같음
  poweredByHeader: false,
  // Sequelize · mysql2는 번들에 넣지 않고 node_modules에서 그대로 읽음(Next.js 문서 serverExternalPackages)
  serverExternalPackages: ["sequelize", "mysql2"],
  // 모든 응답에 붙이는 보안 머리 몇 개 — Express 판의 helmet이 넣는 것 가운데 화면에 영향이 없는 것만(docs/DECISIONS.md)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
