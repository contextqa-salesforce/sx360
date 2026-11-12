import asset from "@sx360/release-assets/lead-to-closed-won";

export async function GET() {
  return new Response(`${JSON.stringify(asset, null, 2)}\n`, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "Content-Disposition":
        'attachment; filename="sx360-lead-to-closed-won-v0.1.0.json"',
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
