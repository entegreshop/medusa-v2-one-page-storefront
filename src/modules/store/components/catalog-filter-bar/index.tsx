"use client"

import React, { useEffect, useMemo, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import {
  PRICE_PRESETS,
  ProductFacets,
  ProductFilterParams,
  SORT_OPTIONS_LIST,
  SortOptions,
  normalizeTrSearch,
  slugifyFacet,
} from "@lib/util/product-filters"

export type CategoryLinkItem = {
  id: string
  name: string
  handle: string
}

type CatalogFilterLayoutProps = {
  title: string
  description?: string | null
  breadcrumbs?: Array<{ label: string; href?: string }>
  categories?: CategoryLinkItem[]
  activeCategoryHandle?: string
  facets: ProductFacets
  totalCount: number
  sortBy: SortOptions
  filters?: ProductFilterParams
  children: React.ReactNode
}

function getColorSwatchStyle(colorName: string): string | null {
  const n = normalizeTrSearch(colorName)
  if (n.includes("siyah") || n.includes("black")) return "#18181b"
  if (n.includes("beyaz") || n.includes("white")) return "#ffffff"
  if (n.includes("ekru") || n.includes("krem") || n.includes("tas")) return "#f5f0e6"
  if (n.includes("bej") || n.includes("vizon") || n.includes("kum")) return "#d6c5b3"
  if (n.includes("kahve") || n.includes("taba") || n.includes("camel")) return "#7c4a2d"
  if (n.includes("haki") || n.includes("zeytin")) return "#556b2f"
  if (n.includes("bordo") || n.includes("visne") || n.includes("murdu")) return "#7f1d1d"
  if (n.includes("kirmizi") || n.includes("red")) return "#dc2626"
  if (n.includes("lacivert") || n.includes("navy")) return "#1e3a5f"
  if (n.includes("mavi") || n.includes("indigo") || n.includes("kot")) return "#2563eb"
  if (n.includes("yesil") || n.includes("mint") || n.includes("zumrut")) return "#16a34a"
  if (n.includes("pembe") || n.includes("pudra") || n.includes("fusya")) return "#ec4899"
  if (n.includes("mor") || n.includes("lila") || n.includes("eflatun")) return "#9333ea"
  if (n.includes("gri") || n.includes("antrasit") || n.includes("fume")) return "#71717a"
  if (n.includes("sari") || n.includes("hardal")) return "#eab308"
  if (n.includes("turuncu") || n.includes("kiremit") || n.includes("mercan")) return "#ea580c"
  return null
}

export default function CatalogFilterLayout({
  title,
  description,
  breadcrumbs = [],
  categories = [],
  activeCategoryHandle,
  facets,
  totalCount,
  sortBy,
  filters,
  children,
}: CatalogFilterLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [showMobileCustomPrice, setShowMobileCustomPrice] = useState(false)
  const [colorQuery, setColorQuery] = useState("")
  const [keywordInput, setKeywordInput] = useState(filters?.q || "")
  const [minInput, setMinInput] = useState(
    filters?.minPrice !== undefined ? String(filters.minPrice) : ""
  )
  const [maxInput, setMaxInput] = useState(
    filters?.maxPrice !== undefined ? String(filters.maxPrice) : ""
  )

  useEffect(() => {
    setKeywordInput(filters?.q || "")
    setMinInput(filters?.minPrice !== undefined ? String(filters.minPrice) : "")
    setMaxInput(filters?.maxPrice !== undefined ? String(filters.maxPrice) : "")
  }, [filters?.q, filters?.minPrice, filters?.maxPrice])

  const selectedColors = useMemo(() => filters?.colors || [], [filters?.colors])
  const selectedSizes = useMemo(() => filters?.sizes || [], [filters?.sizes])

  const selectedColorSlugs = useMemo(
    () => new Set(selectedColors.map((c) => slugifyFacet(c))),
    [selectedColors]
  )
  const selectedSizeSlugs = useMemo(
    () => new Set(selectedSizes.map((s) => slugifyFacet(s))),
    [selectedSizes]
  )

  const activeFilterCount = useMemo(() => {
    let count = selectedColors.length + selectedSizes.length
    if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) count += 1
    if (filters?.q && filters.q.trim()) count += 1
    return count
  }, [selectedColors.length, selectedSizes.length, filters?.minPrice, filters?.maxPrice, filters?.q])

  const visibleColors = useMemo(() => {
    if (!colorQuery.trim()) return facets.colors
    const q = normalizeTrSearch(colorQuery)
    return facets.colors.filter((c) => normalizeTrSearch(c.name).includes(q))
  }, [facets.colors, colorQuery])

  const navigateWithParams = (mutator: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "")
    mutator(params)
    params.delete("page")
    const qs = params.toString()
    const nextUrl = qs ? `${pathname}?${qs}` : `${pathname}`
    startTransition(() => {
      router.push(nextUrl, { scroll: false })
    })
  }

  const handleSortChange = (nextSort: SortOptions) => {
    navigateWithParams((params) => {
      if (nextSort === "created_at") {
        params.delete("sortBy")
      } else {
        params.set("sortBy", nextSort)
      }
    })
  }

  const handleToggleColor = (colorName: string) => {
    const targetSlug = slugifyFacet(colorName)
    const exists = selectedColorSlugs.has(targetSlug)
    const nextList = exists
      ? selectedColors.filter((c) => slugifyFacet(c) !== targetSlug)
      : [...selectedColors, colorName]

    navigateWithParams((params) => {
      if (nextList.length === 0) params.delete("color")
      else params.set("color", nextList.join(","))
    })
  }

  const handleToggleSize = (sizeName: string) => {
    const targetSlug = slugifyFacet(sizeName)
    const exists = selectedSizeSlugs.has(targetSlug)
    const nextList = exists
      ? selectedSizes.filter((s) => slugifyFacet(s) !== targetSlug)
      : [...selectedSizes, sizeName]

    navigateWithParams((params) => {
      if (nextList.length === 0) params.delete("size")
      else params.set("size", nextList.join(","))
    })
  }

  const handlePricePreset = (min?: number, max?: number) => {
    setMinInput(min !== undefined ? String(min) : "")
    setMaxInput(max !== undefined ? String(max) : "")
    setShowMobileCustomPrice(false)
    navigateWithParams((params) => {
      if (min !== undefined) params.set("minPrice", String(min))
      else params.delete("minPrice")
      if (max !== undefined) params.set("maxPrice", String(max))
      else params.delete("maxPrice")
    })
  }

  const handleApplyCustomPrice = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const parsedMin = minInput.trim() !== "" ? Number(minInput) : undefined
    const parsedMax = maxInput.trim() !== "" ? Number(maxInput) : undefined
    setShowMobileCustomPrice(false)
    navigateWithParams((params) => {
      if (parsedMin !== undefined && Number.isFinite(parsedMin) && parsedMin >= 0) {
        params.set("minPrice", String(Math.floor(parsedMin)))
      } else {
        params.delete("minPrice")
      }
      if (parsedMax !== undefined && Number.isFinite(parsedMax) && parsedMax > 0) {
        params.set("maxPrice", String(Math.ceil(parsedMax)))
      } else {
        params.delete("maxPrice")
      }
    })
  }

  const handleApplyKeyword = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const trimmed = keywordInput.trim()
    navigateWithParams((params) => {
      if (trimmed) params.set("q", trimmed)
      else params.delete("q")
    })
  }

  const handleClearKeyword = () => {
    setKeywordInput("")
    navigateWithParams((params) => {
      params.delete("q")
    })
  }

  const handleClearAllFilters = () => {
    setKeywordInput("")
    setMinInput("")
    setMaxInput("")
    setShowMobileCustomPrice(false)
    navigateWithParams((params) => {
      params.delete("color")
      params.delete("size")
      params.delete("minPrice")
      params.delete("maxPrice")
      params.delete("q")
    })
  }

  const isPresetActive = (min?: number, max?: number) => {
    if (min === undefined && max === undefined) {
      return filters?.minPrice === undefined && filters?.maxPrice === undefined
    }
    return filters?.minPrice === min && filters?.maxPrice === max
  }

  return (
    <div className="content-container py-4 sm:py-6" data-testid="category-container">
      {/* Breadcrumbs */}
      {breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 mb-3"
        >
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && <span className="text-slate-300">/</span>}
              {crumb.href ? (
                <LocalizedClientLink
                  href={crumb.href}
                  className="hover:text-slate-900 transition-colors"
                >
                  {crumb.label}
                </LocalizedClientLink>
              ) : (
                <span className="text-slate-800 font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Top Light-Toned Header Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50/90 to-white px-4 py-4 sm:px-6 sm:py-5 mb-4 sm:mb-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1
                className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
                data-testid="category-page-title"
              >
                {title}
              </h1>
              <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-xs">
                {totalCount} ürün
              </span>
              {isPending && (
                <span className="text-xs font-medium text-slate-400 animate-pulse">
                  Güncelleniyor...
                </span>
              )}
            </div>
            {description && (
              <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-2xl line-clamp-2">
                {description}
              </p>
            )}
          </div>

          {/* Desktop Sort Dropdown */}
          <div className="hidden small:flex items-center gap-2 flex-shrink-0">
            <label
              htmlFor="catalog-sort-select"
              className="text-xs font-medium text-slate-500"
            >
              Sırala:
            </label>
            <select
              id="catalog-sort-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as SortOptions)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs focus:border-slate-900 focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS_LIST.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Quick Search & Sort Row */}
        <div className="flex small:hidden items-center gap-2 mt-3">
          <form onSubmit={handleApplyKeyword} className="relative flex-1">
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Bu kategoride ara..."
              className="w-full h-9 rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            {keywordInput ? (
              <button
                type="button"
                onClick={handleClearKeyword}
                aria-label="Aramayı temizle"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs px-1"
              >
                ✕
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Ara"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z" />
                </svg>
              </button>
            )}
          </form>

          <select
            aria-label="Sıralama"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as SortOptions)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            {SORT_OPTIONS_LIST.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile Horizontal Carousels: Categories, Sizes, Colors, Price */}
        <div className="flex flex-col gap-2 mt-3 small:hidden">
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {categories.map((cat) => {
                const isActive = cat.handle === activeCategoryHandle
                return (
                  <LocalizedClientLink
                    key={cat.id}
                    href={`/categories/${cat.handle}`}
                    className={`flex-shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors border ${
                      isActive
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {cat.name}
                  </LocalizedClientLink>
                )
              })}
            </div>
          )}

          {facets.sizes.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="flex-shrink-0 text-[11px] font-semibold text-slate-400 pr-1">
                Beden:
              </span>
              {facets.sizes.map((size) => {
                const active = selectedSizeSlugs.has(size.slug)
                return (
                  <button
                    key={size.slug}
                    type="button"
                    onClick={() => handleToggleSize(size.name)}
                    className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {size.name}
                    <span className={`ml-1 text-[10px] ${active ? "text-slate-300" : "text-slate-400"}`}>
                      ({size.count})
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {facets.colors.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="flex-shrink-0 text-[11px] font-semibold text-slate-400 pr-1">
                Renk:
              </span>
              {facets.colors.map((color) => {
                const active = selectedColorSlugs.has(color.slug)
                const dot = getColorSwatchStyle(color.name)
                return (
                  <button
                    key={color.slug}
                    type="button"
                    onClick={() => handleToggleColor(color.name)}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {dot && (
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-slate-300/80 flex-shrink-0"
                        style={{ backgroundColor: dot }}
                      />
                    )}
                    {color.name}
                  </button>
                )
              })}
            </div>
          )}

          {/* Mobile Price Preset Carousel */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="flex-shrink-0 text-[11px] font-semibold text-slate-400 pr-1">
              Fiyat:
            </span>
            {PRICE_PRESETS.map((preset) => {
              const active = isPresetActive(preset.min, preset.max)
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePricePreset(preset.min, preset.max)}
                  className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setShowMobileCustomPrice((v) => !v)}
              className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                showMobileCustomPrice
                  ? "bg-slate-800 text-white border-slate-800"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              Özel Aralık
            </button>
          </div>

          {showMobileCustomPrice && (
            <form
              onSubmit={handleApplyCustomPrice}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="number"
                min={0}
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
                placeholder="Min ₺"
                className="w-24 h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs focus:border-slate-900 focus:outline-none"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="number"
                min={0}
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                placeholder="Max ₺"
                className="w-24 h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white"
              >
                Uygula
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Active Filter Chips Bar */}
      {activeFilterCount > 0 && (
        <div className="flex items-center flex-wrap gap-1.5 mb-4">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Aktif Filtreler:
          </span>
          {filters?.q && (
            <button
              type="button"
              onClick={handleClearKeyword}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors"
            >
              Arama: &ldquo;{filters.q}&rdquo; <span className="text-slate-500">✕</span>
            </button>
          )}
          {selectedColors.map((color) => (
            <button
              key={`chip-color-${color}`}
              type="button"
              onClick={() => handleToggleColor(color)}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors"
            >
              Renk: {color} <span className="text-slate-500">✕</span>
            </button>
          ))}
          {selectedSizes.map((size) => (
            <button
              key={`chip-size-${size}`}
              type="button"
              onClick={() => handleToggleSize(size)}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors"
            >
              Beden: {size} <span className="text-slate-500">✕</span>
            </button>
          ))}
          {(filters?.minPrice !== undefined || filters?.maxPrice !== undefined) && (
            <button
              type="button"
              onClick={() => handlePricePreset(undefined, undefined)}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors"
            >
              Fiyat:{" "}
              {filters?.minPrice !== undefined ? `${filters.minPrice} ₺` : "0 ₺"} -{" "}
              {filters?.maxPrice !== undefined ? `${filters.maxPrice} ₺` : "∞"}{" "}
              <span className="text-slate-500">✕</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClearAllFilters}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline underline-offset-2 ml-1"
          >
            Tümünü Temizle
          </button>
        </div>
      )}

      {/* Main Content Grid: Desktop Light Sidebar + Product Grid */}
      <div className="flex flex-col small:flex-row small:items-start gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden small:flex flex-col gap-4 w-[250px] flex-shrink-0 sticky top-24">
          {/* Search Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Kategori İçi Arama
            </h2>
            <form onSubmit={handleApplyKeyword} className="relative">
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Elbise, siyah, keten..."
                className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/70 pl-3 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors"
              />
              {keywordInput ? (
                <button
                  type="button"
                  onClick={handleClearKeyword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
                >
                  ✕
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Ara"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z" />
                  </svg>
                </button>
              )}
            </form>
          </div>

          {/* Categories Box */}
          {categories.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Kategoriler
              </h2>
              <ul className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
                {categories.map((cat) => {
                  const isActive = cat.handle === activeCategoryHandle
                  return (
                    <li key={cat.id}>
                      <LocalizedClientLink
                        href={`/categories/${cat.handle}`}
                        className={`block rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? "bg-slate-900 text-white font-semibold"
                            : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                        }`}
                      >
                        {cat.name}
                      </LocalizedClientLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* Sizes Box */}
          {facets.sizes.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Beden
                </h2>
                {selectedSizes.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithParams((p) => {
                        p.delete("size")
                      })
                    }
                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Temizle
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {facets.sizes.map((size) => {
                  const active = selectedSizeSlugs.has(size.slug)
                  return (
                    <button
                      key={size.slug}
                      type="button"
                      onClick={() => handleToggleSize(size.name)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50/70 text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-white"
                      }`}
                    >
                      {size.name}
                      <span className={`ml-1 text-[10px] ${active ? "text-slate-300" : "text-slate-400"}`}>
                        ({size.count})
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Colors Box */}
          {facets.colors.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Renk
                </h2>
                {selectedColors.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithParams((p) => {
                        p.delete("color")
                      })
                    }
                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Temizle
                  </button>
                )}
              </div>
              {facets.colors.length > 8 && (
                <input
                  type="text"
                  value={colorQuery}
                  onChange={(e) => setColorQuery(e.target.value)}
                  placeholder="Renk ara..."
                  className="w-full h-8 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 text-xs mb-2 focus:bg-white focus:border-slate-900 focus:outline-none"
                />
              )}
              <div className="flex flex-col gap-1 max-h-52 overflow-y-auto pr-1">
                {visibleColors.map((color) => {
                  const active = selectedColorSlugs.has(color.slug)
                  const dot = getColorSwatchStyle(color.name)
                  return (
                    <button
                      key={color.slug}
                      type="button"
                      onClick={() => handleToggleColor(color.name)}
                      className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition-colors ${
                        active
                          ? "bg-slate-900 text-white font-semibold"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        {dot && (
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300/90 flex-shrink-0"
                            style={{ backgroundColor: dot }}
                          />
                        )}
                        <span className="truncate">{color.name}</span>
                      </span>
                      <span
                        className={`text-[11px] ${
                          active ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        {color.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Price Range Box */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Fiyat Aralığı
            </h2>
            <div className="flex flex-col gap-1 mb-3">
              {PRICE_PRESETS.map((preset) => {
                const active = isPresetActive(preset.min, preset.max)
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePricePreset(preset.min, preset.max)}
                    className={`text-left rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                      active
                        ? "bg-slate-900 text-white font-semibold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
            <form onSubmit={handleApplyCustomPrice} className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
                placeholder="Min"
                className="w-full h-8 rounded-lg border border-slate-200 bg-slate-50/70 px-2 text-xs focus:bg-white focus:border-slate-900 focus:outline-none"
              />
              <span className="text-slate-400 text-xs">-</span>
              <input
                type="number"
                min={0}
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                placeholder="Max"
                className="w-full h-8 rounded-lg border border-slate-200 bg-slate-50/70 px-2 text-xs focus:bg-white focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="h-8 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 text-xs font-semibold text-white flex-shrink-0 transition-colors"
              >
                Git
              </button>
            </form>
          </div>
        </aside>

        {/* Product Listing Column */}
        <div className="w-full min-w-0">
          {totalCount === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 py-14 px-6 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Seçtiğiniz filtrelere uygun ürün bulunamadı.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Farklı bir beden, renk veya fiyat aralığı seçerek tekrar deneyebilirsiniz.
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  Filtreleri Temizle
                </button>
              )}
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  )
}
