"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { N11ProductCard } from "@modules/home/components/category-tabs"

export type RelatedCategoryTabItem = {
  handle: string
  name: string
  count: number
}

type CategoryRelatedProductsProps = {
  primaryCategoryName: string | null
  primaryCategoryHandle: string | null
  products: HttpTypes.StoreProduct[]
  tabs: RelatedCategoryTabItem[]
  region: HttpTypes.StoreRegion
}

const INITIAL_PAGE_SIZE = 12

export default function CategoryRelatedProducts({
  primaryCategoryName,
  primaryCategoryHandle,
  products,
  tabs,
  region,
}: CategoryRelatedProductsProps) {
  const defaultTab = tabs[0]?.handle || "tumu"
  const [selectedTab, setSelectedTab] = useState<string>(defaultTab)
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_PAGE_SIZE)
  const pillScrollRef = useRef<HTMLDivElement>(null)
  const [showPillLeft, setShowPillLeft] = useState(false)
  const [showPillRight, setShowPillRight] = useState(false)

  useEffect(() => {
    setSelectedTab(defaultTab)
    setVisibleCount(INITIAL_PAGE_SIZE)
  }, [defaultTab])

  const checkPillScroll = () => {
    const el = pillScrollRef.current
    if (!el) return
    setShowPillLeft(el.scrollLeft > 8)
    setShowPillRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8)
  }

  useEffect(() => {
    const el = pillScrollRef.current
    if (!el) return
    checkPillScroll()
    el.addEventListener("scroll", checkPillScroll)
    window.addEventListener("resize", checkPillScroll)
    return () => {
      el.removeEventListener("scroll", checkPillScroll)
      window.removeEventListener("resize", checkPillScroll)
    }
  }, [tabs])

  const scrollPills = (dir: "left" | "right") => {
    const el = pillScrollRef.current
    if (!el) return
    el.scrollBy({
      left: dir === "left" ? -260 : 260,
      behavior: "smooth",
    })
  }

  const filteredProducts = useMemo(() => {
    if (selectedTab === "tumu") return products
    return products.filter((p) =>
      (p.categories || []).some((c: any) => c?.handle === selectedTab)
    )
  }, [products, selectedTab])

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  )

  const remainingCount = Math.max(0, filteredProducts.length - visibleCount)
  const accentColor = "#111827"
  const headingTitle = primaryCategoryName
    ? `Benzer ${primaryCategoryName} ve Kombin Önerileri`
    : "Benzer Ürünler"
  const viewAllHref =
    selectedTab !== "tumu"
      ? `/categories/${selectedTab}`
      : primaryCategoryHandle
      ? `/categories/${primaryCategoryHandle}`
      : "/store"

  return (
    <section className="w-full select-none">
      {/* 1. Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[19px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
            {headingTitle}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 text-[11.5px] font-semibold text-slate-600">
            {filteredProducts.length} Ürün
          </span>
        </div>

        <LocalizedClientLink
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-slate-900 hover:underline transition-opacity hover:opacity-80 shrink-0"
        >
          <span>Tümünü Gör</span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </LocalizedClientLink>
      </div>

      {/* 2. Horizontal Scrollable Category Pill Tabs */}
      {tabs.length > 1 && (
        <div className="relative mb-6">
          {showPillLeft && (
            <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center pr-4 bg-gradient-to-r from-white via-white/95 to-transparent">
              <button
                type="button"
                onClick={() => scrollPills("left")}
                aria-label="Kategorileri Sola Kaydır"
                className="w-8 h-8 rounded-full bg-white border border-[#e5e7eb] shadow-[0_2px_8px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#374151] hover:text-black transition cursor-pointer"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
            </div>
          )}

          <div
            ref={pillScrollRef}
            className="flex items-center gap-2.5 overflow-x-auto no-scrollbar scroll-smooth py-1 pr-10"
            style={{ scrollbarWidth: "none" }}
          >
            {tabs.map((tab) => {
              const isActive = selectedTab === tab.handle
              return (
                <button
                  key={tab.handle}
                  type="button"
                  onClick={() => {
                    setSelectedTab(tab.handle)
                    setVisibleCount(INITIAL_PAGE_SIZE)
                  }}
                  className={`h-[38px] px-4 md:px-5 rounded-full inline-flex items-center justify-center gap-1.5 text-[13px] whitespace-nowrap transition-all duration-150 shrink-0 cursor-pointer ${
                    isActive
                      ? "font-bold text-white bg-slate-900 border border-slate-900 shadow-2xs"
                      : "border border-[#e2e5ec] bg-white text-[#374151] font-medium hover:border-[#cbd5e1] hover:text-[#111827]"
                  }`}
                >
                  <span>{tab.name}</span>
                  <span
                    className={`text-[11px] ${
                      isActive
                        ? "font-semibold text-slate-300"
                        : "font-normal text-slate-400"
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              )
            })}
          </div>

          {showPillRight && (
            <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center pl-4 bg-gradient-to-l from-white via-white/95 to-transparent">
              <button
                type="button"
                onClick={() => scrollPills("right")}
                aria-label="Kategorileri Sağa Kaydır"
                className="w-8 h-8 rounded-full bg-white border border-[#e5e7eb] shadow-[0_2px_8px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#374151] hover:text-black transition cursor-pointer"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Related Products Grid */}
      <ul className="grid grid-cols-2 small:grid-cols-3 medium:grid-cols-4 gap-3 sm:gap-5">
        {visibleProducts.map((item, idx) => (
          <li key={item.id}>
            <N11ProductCard
              product={item}
              region={region}
              index={idx}
              accentColor={accentColor}
              freeShippingText="HIZLI KARGO"
            />
          </li>
        ))}
      </ul>

      {/* 4. Load More Button */}
      {remainingCount > 0 && (
        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 12)}
            className="px-6 py-2.5 rounded-full bg-[#f4f6f9] hover:bg-slate-200/80 border border-slate-200 text-[12.5px] font-bold text-slate-800 transition cursor-pointer"
          >
            Daha Fazla Ürün Göster (+{remainingCount})
          </button>
        </div>
      )}
    </section>
  )
}
