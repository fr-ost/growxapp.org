import { IconSprite } from "@/components/icons";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/config/site";
import { baseKeywords, TWITTER_HANDLES } from "@/lib/seo";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GoogleTag } from "@/components/google-tag";
import { NewSignupConversion } from "@/components/new-signup-conversion";
import { PageRuntime } from "@/components/page-runtime";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { ConsentedAnalytics } from "@/components/consent/consented-scripts";
import { SiteAnalytics } from "@/components/site-analytics";
import { EdgeMark } from "@/components/edge-mark";
import { EDGE_SCRIPT } from "@/lib/edge-store";
import "./globals.css";

/** The site's own two font files (src/fonts/README.md): one for text, one for headings. Until they are there, a system font
 *  scaled to the same width stands in, so nothing moves when they arrive. */
const text = localFont({ src: "../fonts/inter-text.woff2", weight: "400 800", variable: "--font-text", display: "swap" });
const heading = localFont({ src: "../fonts/jakarta-headings.woff2", weight: "700 800", variable: "--font-heading", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  keywords: baseKeywords,
  authors: [{ name: site.author, url: site.authorUrl }],
  creator: site.author,
  publisher: site.name,
  category: "technology",
  alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: "GrowX Blog" }] } },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_US",
    title: `${site.name}: ${site.tagline}`,
    description: site.description,
    url: "/",
  },
  twitter: { card: "summary_large_image", ...TWITTER_HANDLES, title: `${site.name}: ${site.tagline}`, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false, email: false, address: false },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = { themeColor: site.themeColor, colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the script adds an attribute that is not in the server's HTML.
    <html lang="en" className={`${text.variable} ${heading.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EDGE_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col overflow-x-clip">
        <IconSprite />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter />
        <EdgeMark />
        <PageRuntime />
        <GoogleTag />
        <NewSignupConversion />
        {/* Vercel Web Analytics only exists on Vercel deployments (its script is served by Vercel). */}
        {process.env.VERCEL ? <ConsentedAnalytics /> : null}
        <SiteAnalytics />
        <ConsentBanner />
      </body>
    </html>
  );
}
