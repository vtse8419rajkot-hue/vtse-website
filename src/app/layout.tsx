import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import ErrorBoundary from "@/components/site/ErrorBoundary";
import SourceProtection from "@/components/site/SourceProtection";
import Loader from "@/components/site/Loader";
import ScrollProgress from "@/components/site/ScrollProgress";
import SmoothScroll from "@/components/site/SmoothScroll";
import { VTSE } from "@/lib/constants";
import Script from "next/script";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.vke-vidhi.com"),
  title: {
    default: `${VTSE.name} | Commercial Kitchen Equipment Manufacturer in Rajkot`,
    template: `%s | VTSE`,
  },
  description:
    "Vishvakarma Techno Steel Equipments (VTSE) manufactures commercial kitchen equipments and food processing machinery in Rajkot, India. ISO 9001:2015 certified, 25+ years experience, 500+ machines installed. SS 304 construction, 1-year warranty, free installation.",
  keywords: [
    "commercial kitchen equipment",
    "food processing machinery",
    "kitchen equipment manufacturer rajkot",
    "namkeen making machine",
    "deep fryer",
    "cooking kettle",
    "VTSE",
    "Vishvakarma Techno Steel",
    "SS 304 equipment india",
  ],
  authors: [{ name: VTSE.name }],
  creator: VTSE.name,
  publisher: VTSE.name,
  icons: {
    icon: "/vtse-logo-opt.png",
    apple: "/vtse-logo-opt.png",
  },
  openGraph: {
    title: `${VTSE.name} | Commercial Kitchen Equipment Manufacturer`,
    description:
      "ISO 9001:2015 certified manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India. 25+ years, 500+ machines installed.",
    url: "https://www.vke-vidhi.com",
    siteName: VTSE.shortName,
    type: "website",
    locale: "en_IN",
    images: [{ url: "/images/hero-bg.jpg", width: 1344, height: 768 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "VTSE | Commercial Kitchen Equipment Manufacturer",
    description:
      "ISO 9001:2015 certified manufacturer in Rajkot, India. 25+ years, 500+ machines installed.",
    images: ["/images/hero-bg.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  alternates: { canonical: "https://www.vke-vidhi.com" },
  category: "business",
};

export const viewport: Viewport = {
  themeColor: "#0d6b6b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://www.vke-vidhi.com",
  name: VTSE.name,
  alternateName: VTSE.shortName,
  description:
    "Manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India.",
  url: "https://www.vke-vidhi.com",
  telephone: VTSE.phone,
  email: VTSE.email,
  image: "https://www.vke-vidhi.com/images/hero-bg.jpg",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Rajkot",
    addressRegion: "Gujarat",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: VTSE.coords.lat,
    longitude: VTSE.coords.lng,
  },
  openingHours: "Mo-Sa 09:00-19:00",
  priceRange: "₹₹",
  foundingDate: String(VTSE.established),
  sameAs: [
    "https://www.instagram.com/vishvakarma_techno_steel_india",
    "https://youtube.com/@vishvakarmatechnosteel_india",
    "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/",
    "https://www.linkedin.com/in/kksiddhpura",
  ],
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.7",
    reviewCount: "500",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Search Console Verification */}
        {process.env.SEARCH_CONSOLE_VERIFICATION && (
          <meta
            name="google-site-verification"
            content={process.env.SEARCH_CONSOLE_VERIFICATION}
          />
        )}
        {/* Bing Verification */}
        {process.env.BING_VERIFICATION && (
          <meta
            name="msvalidate.01"
            content={process.env.BING_VERIFICATION}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/* Google Analytics 4 */}
        {process.env.GA4_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.GA4_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.GA4_ID}');
              `}
            </Script>
          </>
        )}
      </head>
      <body
        className={`${inter.variable} ${playfair.variable} antialiased bg-background text-foreground`}
      >
        <Loader />
        <ScrollProgress />
        <SmoothScroll>
          <ErrorBoundary>
            {children}
            <SourceProtection />
          </ErrorBoundary>
        </SmoothScroll>
        <Toaster />
      </body>
    </html>
  );
}
