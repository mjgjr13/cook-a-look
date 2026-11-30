// Generates public/sitemap.xml. Runs predev/prebuild.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SAMPLE_ADVISOR_IDS } from "../src/lib/sampleAdvisors";

const BASE_URL = "https://www.cookalook.com";
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://qdpqfsqjtbvlulekfhoy.supabase.co";
const SUPABASE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFkcHFmc3FqdGJ2bHVsZWtmaG95Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk0MzgyODksImV4cCI6MjA4NTAxNDI4OX0.Rqw-1Lx1Uo5Ar8stFQv4fPE7OkmAlamz21T3BAZocPw";

interface Entry {
  path: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
}

const today = new Date().toISOString().slice(0, 10);

const staticEntries: Entry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/advisors", changefreq: "daily", priority: "0.9" },
  { path: "/ai-concierge", changefreq: "monthly", priority: "0.8" },
  { path: "/become-advisor", changefreq: "monthly", priority: "0.7" },
  { path: "/signin", changefreq: "yearly", priority: "0.3" },
  { path: "/signup", changefreq: "yearly", priority: "0.3" },
  { path: "/support", changefreq: "monthly", priority: "0.5" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/advisor-agreement", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
];

async function fetchAdvisorIds(): Promise<string[]> {
  try {
    // Use the public RPC that backs the advisors listing page so the sitemap
    // mirrors what's actually browsable (approved + listed advisors with photos).
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_advisor_profiles`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as { id: string; is_demo?: boolean | null }[];
    // Sample (demo) profiles are kept out of search results.
    return rows
      .filter((r) => !r.is_demo && !SAMPLE_ADVISOR_IDS.includes(r.id))
      .map((r) => r.id)
      .filter(Boolean);
  } catch {
    return [];
  }
}


function render(entries: Entry[]): string {
  const urls = entries
    .map((e) =>
      [
        "  <url>",
        `    <loc>${BASE_URL}${e.path}</loc>`,
        e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
        e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
        e.priority ? `    <priority>${e.priority}</priority>` : null,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n")
    )
    .join("\n");
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    urls,
    `</urlset>`,
    "",
  ].join("\n");
}

const advisorIds = await fetchAdvisorIds();
const entries: Entry[] = [
  ...staticEntries.map((e) => ({ ...e, lastmod: today })),
  ...advisorIds.map<Entry>((id) => ({
    path: `/advisors/${id}`,
    lastmod: today,
    changefreq: "weekly",
    priority: "0.7",
  })),
];

writeFileSync(resolve("public/sitemap.xml"), render(entries));
console.log(`sitemap.xml written (${entries.length} entries; ${advisorIds.length} advisor profiles)`);
