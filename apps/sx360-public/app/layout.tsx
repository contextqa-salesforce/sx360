import type { Metadata } from "next";
import { SITE_URL, socialMetadata } from "@/lib/site";
import FunnelConsent from "./_components/FunnelConsent";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SX360 Salesforce Release Lab",
    template: "%s · SX360",
  },
  description:
    "Open-source test assets, release-readiness guidance, and a local-first knowledge cockpit for reviewable quality workflows.",
  applicationName: "SX360",
  alternates: { canonical: "/" },
  authors: [{ name: "SX360 contributors" }],
  creator: "SX360 contributors",
  publisher: "SX360 contributors",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  ...socialMetadata({
    title: "SX360 Salesforce Release Lab",
    description: "Open test assets for release-ready teams.",
    path: "/",
  }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
        <FunnelConsent />
      </body>
    </html>
  );
}
