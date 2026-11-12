import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: absoluteUrl("/"),
      lastModified: new Date("2026-08-05"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/tools/release-readiness"),
      lastModified: new Date("2026-08-05"),
      changeFrequency: "weekly",
      priority: 0.98,
    },
    {
      url: absoluteUrl("/assets/lead-to-closed-won"),
      lastModified: new Date("2026-07-26"),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/releases/winter-27-testing-checklist"),
      lastModified: new Date("2026-07-26"),
      changeFrequency: "weekly",
      priority: 0.95,
    },
  ];
}
