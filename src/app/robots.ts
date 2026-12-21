import type { MetadataRoute } from "next";
import { env } from "@/shared/config/currentEnv";
import { paths } from "@/shared/config/paths";

/** /robots.txt — 내 공간 · API · 개발용 화면은 검색 엔진이 읽지 않게, 나머지는 sitemap.xml을 보게 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: [paths.me(), "/api/", "/dev/"] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
