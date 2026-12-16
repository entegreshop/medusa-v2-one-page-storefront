export const dynamic = "force-dynamic"
import { Metadata } from "next"
import { Inter, Plus_Jakarta_Sans } from "next/font/google"
import "../styles/globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
})

import PixelScripts, { fetchStorePixelConfig } from "@modules/layout/components/pixel-scripts"

const BACKEND_URL =
  process.env.MEDUSA_BACKEND_URL ||
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
  "https://api.cizgibutik.com"

const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

async function fetchStoreLogoConfig(): Promise<{
  faviconUrl?: string
  favicon?: string
  logoUrl?: string
  siteTitle?: string
} | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    const headers: Record<string, string> = {}
    if (PUBLISHABLE_API_KEY) {
      headers["x-publishable-api-key"] = PUBLISHABLE_API_KEY
    }
    const res = await fetch(`${BACKEND_URL}/store/logo-config`, {
      headers,
      next: { revalidate: 60 },
      signal: controller.signal,
    } as any)
    clearTimeout(timer)
    if (!res.ok) return null
    const data = await res.json()
    return data?.config || null
  } catch {
    return null
  }
}

function cleanVerificationCode(code?: string): string | undefined {
  if (!code) return undefined
  const trimmed = code.trim()
  if (!trimmed) return undefined
  const contentMatch = trimmed.match(/content=["']([^"']+)["']/i)
  if (contentMatch && contentMatch[1]) {
    return contentMatch[1].trim()
  }
  return trimmed.replace(/^<meta[^>]*>/i, "").replace(/<\/meta>$/i, "").trim()
}

export async function generateMetadata(): Promise<Metadata> {
  const [config, logoConfig] = await Promise.all([
    fetchStorePixelConfig(),
    fetchStoreLogoConfig(),
  ])
  const se = config?.search_engines
  const otherMeta: Record<string, string> = {}

  if (se?.active !== false) {
    if (se?.facebook_verification) {
      const fb = cleanVerificationCode(se.facebook_verification)
      if (fb) otherMeta["facebook-domain-verification"] = fb
    }
    if (se?.bing_verification) {
      const bing = cleanVerificationCode(se.bing_verification)
      if (bing) otherMeta["msvalidate.01"] = bing
    }
    if (se?.pinterest_verification) {
      const pin = cleanVerificationCode(se.pinterest_verification)
      if (pin) otherMeta["p:domain_verify"] = pin
    }
  }

  const googleVerification = cleanVerificationCode(se?.google_verification)
  const yandexVerification = cleanVerificationCode(se?.yandex_verification)

  const rawFavicon = String(logoConfig?.faviconUrl || logoConfig?.favicon || "").trim()
  const activeFavicon =
    rawFavicon && rawFavicon !== "/favicon.ico"
      ? rawFavicon
      : "/favicon.png"

  const siteTitle = logoConfig?.siteTitle?.trim() || "Çizgi Butik"

  return {
    metadataBase: new URL("https://cizgibutik.com"),
    applicationName: siteTitle,
    title: {
      default: `${siteTitle} | Yeni Sezon Kadın Giyim & Online Butik`,
      template: `%s | ${siteTitle}`,
    },
    description:
      "Çizgi Butik ile yeni sezon kadın giyim, kaban, elbise, ikili takım, jean ve dış giyim modellerini keşfedin. Kapıda ödeme, hızlı kargo ve kolay değişim avantajıyla güvenle sipariş verin.",
    keywords: [
      "çizgi butik",
      "kadın giyim",
      "yeni sezon kadın giyim",
      "online butik",
      "kapıda ödeme kadın giyim",
      "kadın kaban",
      "kadın elbise",
      "ikili takım",
      "kadın jean pantolon",
    ],
    icons: {
      icon: [
        { url: activeFavicon, type: "image/png" },
        { url: "/favicon.png", type: "image/png" },
        { url: "/favicon.ico", sizes: "48x48" },
      ],
      shortcut: [activeFavicon],
      apple: [{ url: activeFavicon }],
    },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      url: "https://cizgibutik.com/tr",
      siteName: siteTitle,
      title: `${siteTitle} | Yeni Sezon Kadın Giyim & Online Butik`,
      description:
        "Yeni sezon kadın giyim kombinleri, kapıda ödeme, hızlı kargo ve kolay değişim avantajıyla Çizgi Butik'te.",
      images: [
        {
          url: "https://cizgibutik.com/cizgi-logo.png",
          width: 800,
          height: 400,
          alt: siteTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${siteTitle} | Yeni Sezon Kadın Giyim`,
      description:
        "Yeni sezon kadın giyim kombinleri, kapıda ödeme ve hızlı kargo avantajıyla Çizgi Butik'te.",
      images: ["https://cizgibutik.com/cizgi-logo.png"],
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
      google: se?.active !== false && googleVerification ? googleVerification : undefined,
      yandex: se?.active !== false && yandexVerification ? yandexVerification : undefined,
      other: Object.keys(otherMeta).length > 0 ? otherMeta : undefined,
    },
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://cizgibutik.com/#organization",
        name: "Çizgi Butik",
        url: "https://cizgibutik.com",
        logo: "https://cizgibutik.com/cizgi-logo.png",
        sameAs: [
          "https://instagram.com/cizgibutik",
          "https://facebook.com/cizgibutik",
          "https://tiktok.com/@cizgibutik",
        ],
        contactPoint: {
          "@type": "ContactPoint",
          telephone: "+90-532-337-00-81",
          contactType: "customer service",
          areaServed: "TR",
          availableLanguage: "Turkish",
        },
      },
      {
        "@type": "WebSite",
        "@id": "https://cizgibutik.com/#website",
        url: "https://cizgibutik.com",
        name: "Çizgi Butik",
        publisher: { "@id": "https://cizgibutik.com/#organization" },
        inLanguage: "tr-TR",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://cizgibutik.com/tr/store?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
    ],
  }

  return (
    <html lang="tr" className={`${inter.variable} ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <body className="font-sans" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <PixelScripts />
        {children}
      </body>
    </html>
  )
}
