import type { Metadata } from "next";
import { socialMetadata } from "@/lib/site";

export const metadata: Metadata = {
  title: "Run the local product",
  description:
    "Run the private SX360 Salesforce intelligence product on your own system.",
  alternates: { canonical: "/demo" },
  ...socialMetadata({
    title: "Run the local SX360 product",
    description:
      "Configure and run the private SX360 Salesforce intelligence product on your own system.",
    path: "/demo",
  }),
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function DemoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
