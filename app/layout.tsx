import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import "./globals.css"
import { generateWebsiteJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: {
    default: "Ludosign - Unlock Your Next Movie Night",
    template: "%s | Ludosign",
  },
  description:
    "Unlock your next movie night with Ludosign. Discover trending movies, AI-powered reviews, and personalized recommendations for the perfect cinema experience.",
  keywords: ["movies", "film reviews", "movie recommendations", "cinema", "movie night", "trending movies"],
  authors: [{ name: "Ludosign" }],
  creator: "Ludosign",
  publisher: "Ludosign",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://ludosign.vercel.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    title: "Ludosign - Unlock Your Next Movie Night",
    description:
      "Discover trending movies, AI-powered reviews, and personalized recommendations for the perfect cinema experience",
    siteName: "Ludosign",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ludosign - Unlock Your Next Movie Night",
    description:
      "Discover trending movies, AI-powered reviews, and personalized recommendations for the perfect cinema experience",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "your-google-verification-code",
  },
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Added website JSON-LD structured data
  const websiteJsonLd = generateWebsiteJsonLd()

  return (
    <html lang="en">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  )
}
