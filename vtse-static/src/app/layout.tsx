import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Loader from "@/components/site/Loader";
import ScrollProgress from "@/components/site/ScrollProgress";
import SmoothScroll from "@/components/site/SmoothScroll";
 import ReviewPopup from "@/components/site/ReviewPopup";
import SourceProtection from "@/components/site/SourceProtection";
import { VTSE } from "@/lib/constants";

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
    "Vishvakarma Techno Steel Equipments",
    "SS 304 equipment india",
  ],
  authors: [{ name: VTSE.name }],
  creator: VTSE.name,
  publisher: VTSE.name,
  metadataBase: new URL("https://vke-vidhi.com"),
  alternates: {
    canonical: "https://vke-vidhi.com/",
  },
  icons: {
    icon: "/vtse-logo-opt.png",
    apple: "/vtse-logo-opt.png",
  },
  openGraph: {
    title: `${VTSE.name} | Commercial Kitchen Equipment Manufacturer`,
    description:
      "ISO 9001:2015 certified manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India. 25+ years, 500+ machines installed.",
    siteName: VTSE.shortName,
    type: "website",
    locale: "en_IN",
    url: "https://vke-vidhi.com/",
    images: [{ url: "https://vke-vidhi.com/images/hero-bg.jpg", width: 1344, height: 768, alt: "VTSE Commercial Kitchen Equipment Manufacturing" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "VTSE | Commercial Kitchen Equipment Manufacturer",
    description:
      "ISO 9001:2015 certified manufacturer in Rajkot, India. 25+ years, 500+ machines installed.",
    images: ["https://vke-vidhi.com/images/hero-bg.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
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
  name: VTSE.name,
  alternateName: VTSE.shortName,
  description:
    "Manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India.",
  telephone: VTSE.phone,
  email: VTSE.email,
  image: "/images/hero-bg.jpg",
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
        {/* GA4 Tracking */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-PDBC44T9ZP"></script>
        <script dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-PDBC44T9ZP');` }} />
        {/* Google AdSense */}
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2096618089787953" crossOrigin="anonymous"></script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${inter.variable} ${playfair.variable} antialiased`} suppressHydrationWarning>
        <Loader />
        <ScrollProgress />
        <SmoothScroll />
        <SourceProtection />
        <Toaster />
        <ReviewPopup />
        {children}
      </body>
    </html>
  );
}
