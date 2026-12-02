"use client"

import React, { useState, useEffect, useRef, useMemo } from "react"
import { HttpTypes } from "@medusajs/types"
import { generateUniqueProductReviews } from "./generate-product-reviews"

export type ReviewItem = {
  id: string
  no?: number
  product_id?: string
  product_title?: string
  customer_name: string
  color?: string
  size?: string
  rating: number
  comment: string
  media_url?: string
  media_type?: "image" | "video"
  media_urls?: string[]
  active?: boolean
  verified_purchase?: boolean
  helpful_count?: number
  created_at?: string
}

type ProductReviewsProps = {
  product: HttpTypes.StoreProduct
}

const TR_MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
]

function formatReviewDateTr(raw?: string): string {
  if (!raw) return "15 Kasım 2026"
  const dotMatch = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/)
  if (dotMatch) {
    const day = dotMatch[1].padStart(2, "0")
    const monthIdx = Math.max(0, Math.min(11, parseInt(dotMatch[2], 10) - 1))
    return `${day} ${TR_MONTHS[monthIdx]} ${dotMatch[3]}`
  }
  return raw
}

const isVideoMedia = (url?: string, type?: string) => {
  if (!url) return false
  if (type === "video") return true
  return /\.(mp4|webm|mov|ogg|avi)($|\?)/i.test(url) || url.startsWith("data:video/")
}

const LEGACY_GENERIC_REVIEW_IDS = new Set([
  "rev_1",
  "rev_2",
  "rev_3",
  "rev_default_1",
  "rev_default_2",
  "rev_default_3",
])

function isLegacyGenericDuplicateReview(r: ReviewItem): boolean {
  if (!r) return true
  if (LEGACY_GENERIC_REVIEW_IDS.has(String(r.id))) return true
  if (r.product_id === "all") return true
  const name = (r.customer_name || "").trim()
  const comment = (r.comment || "").trim()
  if (
    (name === "Mehmet A." && comment.startsWith("Malzeme kalitesi harika, birebir uyumlu geldi")) ||
    (name === "Seda K." && comment.startsWith("Rengi, dokusu ve duruşu muazzam")) ||
    (name === "Emre T." && comment.startsWith("Gerçekten fiyat performans olarak çok başarılı"))
  ) {
    return true
  }
  return false
}

const StarIcon = ({ filled, className = "w-3.5 h-3.5" }: { filled: boolean; className?: string }) => (
  <svg
    className={`${className} ${filled ? "text-[#ffc000] fill-[#ffc000]" : "text-slate-200 fill-slate-200"}`}
    viewBox="0 0 20 20"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
)

const ProductReviews: React.FC<ProductReviewsProps> = ({ product }) => {
  const generatedReviews = useMemo(() => generateUniqueProductReviews(product), [product])
  const [reviews, setReviews] = useState<ReviewItem[]>(generatedReviews)

  useEffect(() => {
    setReviews(generatedReviews)
  }, [generatedReviews])

  const [showWriteModal, setShowWriteModal] = useState(false)
  const [showAllModal, setShowAllModal] = useState(false)
  const [showStarPopover, setShowStarPopover] = useState(false)
  const [modalFilter, setModalFilter] = useState<"all" | "media">("all")
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({})
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string
    type: "image" | "video"
    author: string
    comment: string
    rating: number
  } | null>(null)

  const sliderRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  // Write Review Form State
  const [customerName, setCustomerName] = useState("")
  const [selectedColor, setSelectedColor] = useState("STANDART")
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState("")
  const [mediaPreview, setMediaPreview] = useState("")
  const [mediaFile, setMediaFile] = useState<{ name: string; type: string; base64: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const productColors: string[] = useMemo(() => {
    const colorOpt = product.options?.find(
      (o) =>
        o.title?.toLowerCase().includes("renk") ||
        o.title?.toLowerCase().includes("color") ||
        o.title?.toLowerCase().includes("seçenek")
    )
    if (colorOpt?.values && colorOpt.values.length > 0) {
      return colorOpt.values.map((v: any) => String(v.value || v).toUpperCase())
    }
    return ["STANDART", "SİYAH", "BEYAZ", "BEJ", "EKRU", "KAHVE"]
  }, [product.options])

  useEffect(() => {
    if (productColors.length > 0) {
      setSelectedColor(productColors[0])
    }
  }, [productColors])

  const fetchReviews = async () => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "https://api.cizgibutik.com"
      const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
      const headers: Record<string, string> = {}
      if (publishableKey) {
        headers["x-publishable-api-key"] = publishableKey
      }

      const res = await fetch(
        `${backendUrl}/store/product-reviews?product_id=${encodeURIComponent(product.id || "")}`,
        { headers, signal: AbortSignal.timeout(4000) }
      )
      if (res.ok) {
        const data = await res.json()
        if (data?.success && Array.isArray(data.reviews)) {
          const customProductReviews = data.reviews.filter(
            (r: ReviewItem) =>
              !isLegacyGenericDuplicateReview(r) &&
              r.product_id &&
              r.product_id === product.id
          )
          if (customProductReviews.length > 0) {
            const combined = [...customProductReviews, ...generatedReviews]
            const seenIds = new Set<string>()
            const deduped = combined.filter((item) => {
              if (seenIds.has(item.id)) return false
              seenIds.add(item.id)
              return true
            })
            setReviews(deduped)
            return
          }
        }
      }
      setReviews(generatedReviews)
    } catch {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem(`reviews-${product.id}`)
        if (saved) {
          try {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed)) {
              const cleanLocal = parsed.filter((r: ReviewItem) => !isLegacyGenericDuplicateReview(r))
              if (cleanLocal.length > 0) {
                setReviews(cleanLocal)
                return
              }
            }
          } catch {}
        }
      }
      setReviews(generatedReviews)
    }
  }

  useEffect(() => {
    fetchReviews()
  }, [product.id])

  const checkScrollState = () => {
    const el = sliderRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 8)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8)
  }

  useEffect(() => {
    const el = sliderRef.current
    if (!el) return
    checkScrollState()
    el.addEventListener("scroll", checkScrollState)
    window.addEventListener("resize", checkScrollState)
    return () => {
      el.removeEventListener("scroll", checkScrollState)
      window.removeEventListener("resize", checkScrollState)
    }
  }, [reviews])

  const scrollCarousel = (dir: "left" | "right") => {
    const el = sliderRef.current
    if (!el) return
    const delta = Math.max(280, Math.round(el.clientWidth * 0.78))
    el.scrollBy({
      left: dir === "left" ? -delta : delta,
      behavior: "smooth",
    })
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result as string
      setMediaPreview(base64)
      setMediaFile({
        name: file.name,
        type: file.type,
        base64,
      })
    }
    reader.readAsDataURL(file)
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!comment.trim()) return

    setSubmitting(true)
    try {
      const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "https://api.cizgibutik.com"
      const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
      const headers: Record<string, string> = { "Content-Type": "application/json" }
      if (publishableKey) {
        headers["x-publishable-api-key"] = publishableKey
      }

      const payload: any = {
        product_id: product.id,
        product_title: product.title,
        product_handle: product.handle,
        product_thumbnail: product.thumbnail || product.images?.[0]?.url || "",
        customer_name: customerName.trim() || "Müşteri",
        color: selectedColor,
        rating,
        comment: comment.trim(),
      }

      if (mediaFile) {
        payload.filename = mediaFile.name
        payload.filetype = mediaFile.type
        payload.base64 = mediaFile.base64
        payload.media_type = mediaFile.type.startsWith("video/") ? "video" : "image"
      }

      const res = await fetch(`${backendUrl}/store/product-reviews`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        const data = await res.json()
        if (data?.review) {
          setReviews((prev) => [data.review, ...prev])
        } else {
          await fetchReviews()
        }
      } else {
        throw new Error("Sunucu hatası")
      }
    } catch {
      const fallbackReview: ReviewItem = {
        id: `local_${Date.now()}`,
        customer_name: customerName.trim() || "Müşteri",
        color: selectedColor,
        rating,
        comment: comment.trim(),
        media_url: mediaPreview || "",
        media_type: mediaFile?.type.startsWith("video/") ? "video" : "image",
        verified_purchase: true,
        helpful_count: 1,
        created_at: new Date().toLocaleDateString("tr-TR"),
      }
      const next = [fallbackReview, ...reviews]
      setReviews(next)
      if (typeof window !== "undefined") {
        localStorage.setItem(`reviews-${product.id}`, JSON.stringify(next))
      }
    } finally {
      setSubmitting(false)
      setCustomerName("")
      setComment("")
      setRating(5)
      setMediaPreview("")
      setMediaFile(null)
      setShowWriteModal(false)
    }
  }

  const averageRating = useMemo(
    () =>
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
        : "5.0",
    [reviews]
  )

  const mediaReviews = useMemo(() => reviews.filter((r) => Boolean(r.media_url)), [reviews])

  const starDistribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    for (const r of reviews) {
      const st = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))))
      dist[st] = (dist[st] || 0) + 1
    }
    return dist
  }, [reviews])

  const fitmentLabel = useMemo(() => {
    const t = (product.title || "").toLowerCase()
    if (t.includes("oversize") || t.includes("bol kesim") || t.includes("salaş")) {
      return "Rahat / Oversize Kalıp"
    }
    if (t.includes("slim") || t.includes("dar kalıp") || t.includes("korse")) {
      return "Dar Kalıp"
    }
    return "Tam Kalıp"
  }, [product.title])

  const recommendationText =
    "Kullanıcıların çoğu kendi bedeninizi almanızı öneriyor."

  const modalReviews = modalFilter === "media" ? mediaReviews : reviews

  return (
    <section id="product-reviews" className="mt-8 pt-6 border-t border-slate-200/80 scroll-mt-24">
      {/* 1. Compact Section Header Row */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-[17px] sm:text-[19px] font-bold text-slate-900 tracking-tight">
          Ürün Değerlendirmeleri
        </h2>

        <button
          type="button"
          onClick={() => setShowWriteModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#f27a1a] hover:text-[#f27a1a] text-slate-700 text-[12px] font-semibold transition cursor-pointer"
        >
          <span>✎</span>
          <span>Değerlendirme Yap</span>
        </button>
      </div>

      {/* 2. Trendyol-Style Compact Cream Summary Bar */}
      <div className="relative rounded-xl bg-[#fef8eb] border border-[#fdebc8] px-4 py-3 mb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Left Rating + Counts */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon
                key={s}
                filled={s <= Math.round(Number(averageRating) || 5)}
                className="w-4 h-4 sm:w-[18px] sm:h-[18px]"
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowStarPopover((p) => !p)}
            className="inline-flex items-center gap-1 text-[16px] sm:text-[17px] font-bold text-slate-900 cursor-pointer"
          >
            <span>{averageRating}</span>
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <span className="text-slate-300">•</span>

          <button
            type="button"
            onClick={() => {
              setModalFilter("all")
              setShowAllModal(true)
            }}
            className="text-[12.5px] font-semibold text-slate-800 hover:underline cursor-pointer"
          >
            {reviews.length} Değerlendirme
          </button>

          <span className="text-slate-300">•</span>

          <button
            type="button"
            onClick={() => {
              setModalFilter(mediaReviews.length > 0 ? "media" : "all")
              setShowAllModal(true)
            }}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-slate-800 hover:underline cursor-pointer"
          >
            <span>{reviews.length} Yorum</span>
            {mediaReviews.length > 0 && (
              <svg className="w-3.5 h-3.5 text-slate-700" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 3L7.17 5H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V7a2 2 0 00-2-2h-3.17L15 3H9zm3 14a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z" />
              </svg>
            )}
          </button>
        </div>

        {/* Right Fitment Recommendation Pill */}
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#f27a1a] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <span className="text-[12px] sm:text-[12.5px] font-semibold text-slate-800 leading-snug">
            {recommendationText}
          </span>
        </div>

        {/* Optional Star Breakdown Popover */}
        {showStarPopover && (
          <div className="absolute left-4 top-full mt-1.5 z-30 w-60 rounded-xl bg-white border border-slate-200 shadow-xl p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">{averageRating} / 5 Puan Dağılımı</span>
              <button
                type="button"
                onClick={() => setShowStarPopover(false)}
                className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
            {[5, 4, 3, 2, 1].map((st) => {
              const cnt = starDistribution[st] || 0
              const pct = reviews.length > 0 ? Math.round((cnt / reviews.length) * 100) : 0
              return (
                <div key={st} className="flex items-center gap-2 text-[11px] py-0.5">
                  <span className="w-8 font-semibold text-slate-600">{st} ★</span>
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#ffc000] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-6 text-right text-slate-500">{cnt}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. Compact 4-Card Horizontal Carousel */}
      <div className="relative group/rev">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollCarousel("left")}
            aria-label="Önceki Yorumlar"
            className="absolute -left-2 sm:-left-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-[0_3px_10px_rgba(15,23,42,0.12)] flex items-center justify-center text-slate-700 hover:text-slate-950 hover:scale-105 transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollCarousel("right")}
            aria-label="Sonraki Yorumlar"
            className="absolute -right-2 sm:-right-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-[0_3px_10px_rgba(15,23,42,0.12)] flex items-center justify-center text-slate-700 hover:text-slate-950 hover:scale-105 transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        <div
          ref={sliderRef}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth py-0.5"
          style={{ scrollbarWidth: "none" }}
        >
          {reviews.map((rev, idx) => {
            const starCount = Math.min(5, Math.max(1, Number(rev.rating || 5)))
            const isVid = isVideoMedia(rev.media_url, rev.media_type)
            const revKey = rev.id || String(idx)
            const isLiked = Boolean(likedIds[revKey])
            const helpfulNum = (rev.helpful_count || 0) + (isLiked ? 1 : 0)

            return (
              <div
                key={revKey}
                className="snap-start shrink-0 w-[84%] sm:w-[calc(50%-6px)] md:w-[calc(33.333%-8px)] lg:w-[calc(25%-9px)] min-w-[235px] rounded-xl border border-slate-200/90 bg-white p-3.5 flex flex-col justify-between hover:border-slate-300 transition h-[182px]"
              >
                <div>
                  {/* Top Row: Stars + Author/Date + Optional Mini Media Thumbnail */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <StarIcon key={s} filled={s <= starCount} className="w-3.5 h-3.5" />
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 truncate">
                        {rev.customer_name} · {formatReviewDateTr(rev.created_at)}
                      </p>
                    </div>

                    {rev.media_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxMedia({
                            url: rev.media_url!,
                            type: isVid ? "video" : "image",
                            author: rev.customer_name,
                            comment: rev.comment,
                            rating: starCount,
                          })
                        }
                        title="Fotoğrafı Büyüt"
                        className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden shrink-0 relative group cursor-pointer bg-slate-50"
                      >
                        {isVid ? (
                          <video src={rev.media_url} className="w-full h-full object-cover" muted playsInline />
                        ) : (
                          <img src={rev.media_url} alt={rev.customer_name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Attribute Row (Uyum / Yüzey) */}
                  <p className="text-[11.5px] font-bold text-slate-800 mt-1.5 truncate">
                    Kalıp: <span className="font-semibold text-slate-700">{rev.size ? `${fitmentLabel} · Beden ${rev.size}` : fitmentLabel}</span>
                  </p>

                  {/* Clamped Comment */}
                  <p
                    onClick={() => {
                      setModalFilter("all")
                      setShowAllModal(true)
                    }}
                    className="text-[12px] text-slate-600 leading-[1.42] line-clamp-2 mt-1 cursor-pointer hover:text-slate-900"
                  >
                    {rev.comment}
                  </p>
                </div>

                {/* Bottom Seller & Helpful Row */}
                <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-500 truncate">
                    <strong className="font-semibold text-sky-600">Çizgi Butik</strong> satıcısından alındı
                  </span>

                  <button
                    type="button"
                    onClick={() => setLikedIds((prev) => ({ ...prev, [revKey]: !prev[revKey] }))}
                    className={`inline-flex items-center gap-1 shrink-0 transition cursor-pointer ${
                      isLiked ? "text-[#f27a1a] font-bold" : "text-slate-400 hover:text-slate-700"
                    }`}
                    aria-label="Faydalı Buldum"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                      <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                    </svg>
                    {helpfulNum > 0 && <span>{helpfulNum}</span>}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 4. Bottom Divider with Centered "TÜM YORUMLARI GÖSTER >" Pill */}
      <div className="relative flex items-center justify-center mt-5">
        <div className="absolute inset-x-0 top-1/2 border-t border-slate-200/90" />
        <button
          type="button"
          onClick={() => {
            setModalFilter("all")
            setShowAllModal(true)
          }}
          className="relative z-10 inline-flex items-center gap-1.5 px-6 py-2 rounded-full bg-[#f4f6f9] hover:bg-slate-200/80 border border-slate-200 text-[11.5px] font-bold uppercase tracking-wide text-slate-700 hover:text-slate-950 transition cursor-pointer"
        >
          <span>TÜM YORUMLARI GÖSTER ({reviews.length})</span>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* ALL REVIEWS MODAL */}
      {showAllModal && (
        <div
          style={{ zIndex: 99998 }}
          onClick={() => setShowAllModal(false)}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">
                  Tüm Ürün Değerlendirmeleri ({reviews.length})
                </h3>
                <p className="text-[11.5px] text-slate-500 truncate max-w-md">{product.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAllModal(false)
                    setShowWriteModal(true)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#f27a1a] hover:bg-[#dc6a0e] text-white text-[11.5px] font-bold cursor-pointer"
                >
                  + Yorum Yaz
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllModal(false)}
                  className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {mediaReviews.length > 0 && (
              <div className="px-5 py-2.5 border-b border-slate-100 flex items-center gap-2 bg-white">
                <button
                  type="button"
                  onClick={() => setModalFilter("all")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    modalFilter === "all"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Tümü ({reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalFilter("media")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    modalFilter === "media"
                      ? "bg-[#f27a1a] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  📷 Fotoğraflı ({mediaReviews.length})
                </button>
              </div>
            )}

            <div className="p-5 overflow-y-auto space-y-3.5">
              {modalReviews.map((rev, idx) => {
                const starCount = Math.min(5, Math.max(1, Number(rev.rating || 5)))
                const isVid = isVideoMedia(rev.media_url, rev.media_type)
                return (
                  <div key={rev.id || idx} className="rounded-xl border border-slate-200 p-4 bg-white">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <StarIcon key={s} filled={s <= starCount} className="w-3.5 h-3.5" />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-slate-800">{rev.customer_name}</span>
                        <span className="text-[11px] text-slate-400">
                          · {formatReviewDateTr(rev.created_at)}
                        </span>
                      </div>
                      {rev.verified_purchase !== false && (
                        <span className="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          ✓ Onaylı Alıcı
                        </span>
                      )}
                    </div>

                    <p className="text-[11.5px] font-semibold text-slate-700 mb-1.5">
                      Kalıp: {fitmentLabel}{rev.size ? ` · Beden ${rev.size}` : ""}{rev.color && rev.color !== "STANDART" ? ` · ${rev.color}` : ""}
                    </p>

                    <p className="text-[12.5px] text-slate-600 leading-relaxed">{rev.comment}</p>

                    {rev.media_url && (
                      <div
                        onClick={() =>
                          setLightboxMedia({
                            url: rev.media_url!,
                            type: isVid ? "video" : "image",
                            author: rev.customer_name,
                            comment: rev.comment,
                            rating: starCount,
                          })
                        }
                        className="mt-3 w-24 h-20 rounded-lg overflow-hidden border border-slate-200 cursor-pointer bg-slate-50"
                      >
                        {isVid ? (
                          <video src={rev.media_url} className="w-full h-full object-cover" muted playsInline />
                        ) : (
                          <img src={rev.media_url} alt={rev.customer_name} className="w-full h-full object-cover" />
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* WRITE NEW REVIEW MODAL */}
      {showWriteModal && (
        <div
          style={{ zIndex: 99999 }}
          className="fixed inset-0 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-[440px] p-6 relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-[15px] font-extrabold text-slate-900">Değerlendirme Yap</h3>
              <button
                type="button"
                onClick={() => setShowWriteModal(false)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Kapat
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Adınız Soyadınız
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Mehmet A."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                    Yüzey / Seçenek
                  </label>
                  <select
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                  >
                    {productColors.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                    Puanınız
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                  >
                    <option value={5}>5 Yıldız (Mükemmel)</option>
                    <option value={4}>4 Yıldız (Çok İyi)</option>
                    <option value={3}>3 Yıldız (Orta)</option>
                    <option value={2}>2 Yıldız (Geliştirilmeli)</option>
                    <option value={1}>1 Yıldız (Kötü)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Yorumunuz
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Kumaş kalitesi, kalıp ve duruş deneyiminizi paylaşın..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Fotoğraf / Video (İsteğe Bağlı)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {mediaPreview ? (
                      mediaFile?.type.startsWith("video/") ? (
                        <video src={mediaPreview} className="w-full h-full object-cover" muted playsInline />
                      ) : (
                        <img src={mediaPreview} alt="Önizleme" className="w-full h-full object-cover" />
                      )
                    ) : (
                      <span className="text-lg">📷</span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5">
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <span>Görsel / Video Seç</span>
                    </label>
                    {mediaPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setMediaPreview("")
                          setMediaFile(null)
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline text-left cursor-pointer"
                      >
                        Kaldır
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowWriteModal(false)}
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#f27a1a] hover:bg-[#dc6a0e] disabled:opacity-50 text-white text-xs font-bold px-5 py-2 rounded-lg shadow-xs transition-all cursor-pointer"
                >
                  {submitting ? "Gönderiliyor..." : "Yorumu Gönder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIGHTBOX FOR PHOTO / VIDEO REVIEW */}
      {lightboxMedia && (
        <div
          style={{ zIndex: 99999 }}
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="relative bg-black aspect-[4/3] max-h-[65vh] flex items-center justify-center">
              {lightboxMedia.type === "video" ? (
                <video
                  src={lightboxMedia.url}
                  controls
                  autoPlay
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <img
                  src={lightboxMedia.url}
                  alt={lightboxMedia.author}
                  className="max-w-full max-h-full object-contain"
                />
              )}
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white font-bold flex items-center justify-center hover:bg-black cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="p-5 bg-white">
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-900 text-sm">{lightboxMedia.author}</span>
                <span className="text-[#ffc000] font-bold text-xs">
                  {"★".repeat(lightboxMedia.rating)} ({lightboxMedia.rating}.0 / 5)
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{lightboxMedia.comment}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default ProductReviews
