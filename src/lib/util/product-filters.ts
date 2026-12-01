import { HttpTypes } from "@medusajs/types"

export type SortOptions =
  | "created_at"
  | "bestsellers"
  | "price_asc"
  | "price_desc"
  | "title_asc"

export const SORT_OPTIONS_LIST: Array<{
  value: SortOptions
  label: string
  shortLabel: string
}> = [
  { value: "created_at", label: "En Yeniler", shortLabel: "En Yeniler" },
  { value: "bestsellers", label: "Çok Satanlar", shortLabel: "Çok Satanlar" },
  {
    value: "price_asc",
    label: "Fiyat: Düşükten Yükseğe",
    shortLabel: "En Düşük Fiyat",
  },
  {
    value: "price_desc",
    label: "Fiyat: Yüksekten Düşüğe",
    shortLabel: "En Yüksek Fiyat",
  },
  { value: "title_asc", label: "İsme Göre (A - Z)", shortLabel: "A - Z" },
]

export const PRICE_PRESETS: Array<{
  id: string
  label: string
  min?: number
  max?: number
}> = [
  { id: "all", label: "Tüm Fiyatlar" },
  { id: "0-1000", label: "0 ₺ - 1.000 ₺", min: 0, max: 1000 },
  { id: "1000-2500", label: "1.000 ₺ - 2.500 ₺", min: 1000, max: 2500 },
  { id: "2500-5000", label: "2.500 ₺ - 5.000 ₺", min: 2500, max: 5000 },
  { id: "5000+", label: "5.000 ₺ ve Üzeri", min: 5000 },
]

export type ProductFilterParams = {
  colors?: string[]
  sizes?: string[]
  minPrice?: number
  maxPrice?: number
  q?: string
}

export type FacetOption = {
  name: string
  slug: string
  count: number
}

export type ProductFacets = {
  colors: FacetOption[]
  sizes: FacetOption[]
  minAvailablePrice: number
  maxAvailablePrice: number
  totalUnfilteredCount: number
}

export function normalizeTrSearch(input?: string | null): string {
  return String(input || "")
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .toLowerCase()
    .replace(/\u0307/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim()
}

export function slugifyFacet(name: string): string {
  return normalizeTrSearch(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function formatDisplayLabel(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ")
  if (!cleaned) return ""
  const upper = cleaned.toLocaleUpperCase("tr-TR")
  if (
    ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "S/M", "M/L", "L/XL"].includes(
      upper
    ) ||
    /^\d{2}(-\d{2})?$/.test(upper)
  ) {
    return upper
  }
  return cleaned
    .split(" ")
    .map((word) =>
      word.length > 0
        ? word[0].toLocaleUpperCase("tr-TR") +
          word.slice(1).toLocaleLowerCase("tr-TR")
        : ""
    )
    .join(" ")
}

const SIZE_ORDER = [
  "XXS",
  "XS",
  "S",
  "S/M",
  "M",
  "M/L",
  "L",
  "L/XL",
  "XL",
  "XXL",
  "2XL",
  "3XL",
  "32",
  "34",
  "36",
  "38",
  "40",
  "42",
  "44",
  "46",
  "48",
  "STANDART",
  "TEK BEDEN",
]

function getSizeRank(label: string): number {
  const upper = label.toLocaleUpperCase("tr-TR").trim()
  const idx = SIZE_ORDER.indexOf(upper)
  return idx === -1 ? 999 : idx
}

export function getProductMinPrice(product: HttpTypes.StoreProduct): number {
  if (!product?.variants || product.variants.length === 0) return 0
  const amounts = product.variants
    .map((v: any) => Number(v?.calculated_price?.calculated_amount || 0))
    .filter((n) => Number.isFinite(n) && n > 0)
  return amounts.length > 0 ? Math.min(...amounts) : 0
}

export function extractProductColors(product: HttpTypes.StoreProduct): string[] {
  const found = new Map<string, string>()

  const addColor = (raw?: string | null) => {
    if (!raw) return
    const label = formatDisplayLabel(String(raw))
    if (!label) return
    const slug = slugifyFacet(label)
    if (!slug || slug === "default" || slug === "default-option-value") return
    if (!found.has(slug)) {
      found.set(slug, label)
    }
  }

  const options = product?.options || []
  const colorOptionIds = new Set<string>()
  for (const opt of options as any[]) {
    const title = normalizeTrSearch(opt?.title)
    if (
      title.includes("renk") ||
      title.includes("color") ||
      title.includes("colour")
    ) {
      if (opt.id) colorOptionIds.add(opt.id)
      if (Array.isArray(opt.values)) {
        for (const v of opt.values) {
          addColor(typeof v === "string" ? v : v?.value)
        }
      }
    }
  }

  if (Array.isArray(product?.variants)) {
    for (const variant of product.variants as any[]) {
      if (Array.isArray(variant?.options)) {
        for (const vo of variant.options) {
          const optTitle = normalizeTrSearch(vo?.option?.title)
          if (
            colorOptionIds.has(vo?.option_id) ||
            optTitle.includes("renk") ||
            optTitle.includes("color")
          ) {
            addColor(vo?.value)
          }
        }
      }
    }
  }

  return Array.from(found.values())
}

export function extractProductSizes(product: HttpTypes.StoreProduct): string[] {
  const found = new Map<string, string>()

  const addSize = (raw?: string | null) => {
    if (!raw) return
    const label = formatDisplayLabel(String(raw))
    if (!label) return
    const slug = slugifyFacet(label)
    if (!slug || slug === "default" || slug === "default-option-value") return
    if (!found.has(slug)) {
      found.set(slug, label)
    }
  }

  const options = product?.options || []
  const sizeOptionIds = new Set<string>()
  for (const opt of options as any[]) {
    const title = normalizeTrSearch(opt?.title)
    if (
      title.includes("beden") ||
      title.includes("size") ||
      title.includes("numara")
    ) {
      if (opt.id) sizeOptionIds.add(opt.id)
      if (Array.isArray(opt.values)) {
        for (const v of opt.values) {
          addSize(typeof v === "string" ? v : v?.value)
        }
      }
    }
  }

  if (Array.isArray(product?.variants)) {
    for (const variant of product.variants as any[]) {
      if (Array.isArray(variant?.options)) {
        for (const vo of variant.options) {
          const optTitle = normalizeTrSearch(vo?.option?.title)
          if (
            sizeOptionIds.has(vo?.option_id) ||
            optTitle.includes("beden") ||
            optTitle.includes("size")
          ) {
            addSize(vo?.value)
          }
        }
      }
    }
  }

  return Array.from(found.values())
}

function matchesKeyword(product: HttpTypes.StoreProduct, q?: string): boolean {
  if (!q || !q.trim()) return true
  const tokens = normalizeTrSearch(q).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true

  const haystack = normalizeTrSearch(
    [
      product.title,
      product.subtitle,
      product.handle,
      ...(product.categories?.map((c: any) => c?.name) || []),
      ...(product.tags?.map((t: any) => t?.value) || []),
      ...extractProductColors(product),
      ...extractProductSizes(product),
    ]
      .filter(Boolean)
      .join(" ")
  )

  return tokens.every((tok) => haystack.includes(tok))
}

function matchesPrice(
  product: HttpTypes.StoreProduct,
  minPrice?: number,
  maxPrice?: number
): boolean {
  if (minPrice === undefined && maxPrice === undefined) return true
  const price = getProductMinPrice(product)
  if (price <= 0) return false
  if (minPrice !== undefined && price < minPrice) return false
  if (maxPrice !== undefined && price > maxPrice) return false
  return true
}

function matchesColors(
  product: HttpTypes.StoreProduct,
  selectedColors?: string[]
): boolean {
  if (!selectedColors || selectedColors.length === 0) return true
  const targetSlugs = new Set(selectedColors.map(slugifyFacet))
  const productColors = extractProductColors(product).map(slugifyFacet)
  return productColors.some((c) => targetSlugs.has(c))
}

function matchesSizes(
  product: HttpTypes.StoreProduct,
  selectedSizes?: string[]
): boolean {
  if (!selectedSizes || selectedSizes.length === 0) return true
  const targetSlugs = new Set(selectedSizes.map(slugifyFacet))
  const productSizes = extractProductSizes(product).map(slugifyFacet)
  return productSizes.some((s) => targetSlugs.has(s))
}

export function applyProductFilters(
  products: HttpTypes.StoreProduct[],
  filters?: ProductFilterParams
): HttpTypes.StoreProduct[] {
  if (!filters) return products
  return products.filter(
    (p) =>
      matchesKeyword(p, filters.q) &&
      matchesPrice(p, filters.minPrice, filters.maxPrice) &&
      matchesColors(p, filters.colors) &&
      matchesSizes(p, filters.sizes)
  )
}

export function computeProductFacets(
  products: HttpTypes.StoreProduct[],
  filters?: ProductFilterParams
): ProductFacets {
  const colorMap = new Map<string, { name: string; count: number }>()
  const sizeMap = new Map<string, { name: string; count: number }>()
  let minAvailablePrice = Infinity
  let maxAvailablePrice = 0

  for (const product of products) {
    const price = getProductMinPrice(product)
    if (price > 0) {
      if (price < minAvailablePrice) minAvailablePrice = price
      if (price > maxAvailablePrice) maxAvailablePrice = price
    }

    const baseMatchForColor =
      matchesKeyword(product, filters?.q) &&
      matchesPrice(product, filters?.minPrice, filters?.maxPrice) &&
      matchesSizes(product, filters?.sizes)

    if (baseMatchForColor) {
      for (const c of extractProductColors(product)) {
        const slug = slugifyFacet(c)
        const existing = colorMap.get(slug)
        if (existing) {
          existing.count += 1
        } else {
          colorMap.set(slug, { name: c, count: 1 })
        }
      }
    }

    const baseMatchForSize =
      matchesKeyword(product, filters?.q) &&
      matchesPrice(product, filters?.minPrice, filters?.maxPrice) &&
      matchesColors(product, filters?.colors)

    if (baseMatchForSize) {
      for (const s of extractProductSizes(product)) {
        const slug = slugifyFacet(s)
        const existing = sizeMap.get(slug)
        if (existing) {
          existing.count += 1
        } else {
          sizeMap.set(slug, { name: s, count: 1 })
        }
      }
    }
  }

  const colors: FacetOption[] = Array.from(colorMap.entries())
    .map(([slug, data]) => ({ slug, name: data.name, count: data.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "tr-TR"))

  const sizes: FacetOption[] = Array.from(sizeMap.entries())
    .map(([slug, data]) => ({ slug, name: data.name, count: data.count }))
    .sort((a, b) => {
      const ra = getSizeRank(a.name)
      const rb = getSizeRank(b.name)
      if (ra !== rb) return ra - rb
      return b.count - a.count || a.name.localeCompare(b.name, "tr-TR")
    })

  return {
    colors,
    sizes,
    minAvailablePrice: Number.isFinite(minAvailablePrice)
      ? Math.floor(minAvailablePrice)
      : 0,
    maxAvailablePrice: Math.ceil(maxAvailablePrice),
    totalUnfilteredCount: products.length,
  }
}

export function parseFilterSearchParams(searchParams?: {
  color?: string
  size?: string
  minPrice?: string
  maxPrice?: string
  q?: string
}): ProductFilterParams {
  if (!searchParams) return {}

  const colors = searchParams.color
    ? searchParams.color
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : undefined

  const sizes = searchParams.size
    ? searchParams.size
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
    : undefined

  const parsedMin =
    searchParams.minPrice !== undefined && searchParams.minPrice !== ""
      ? Number(searchParams.minPrice)
      : undefined
  const parsedMax =
    searchParams.maxPrice !== undefined && searchParams.maxPrice !== ""
      ? Number(searchParams.maxPrice)
      : undefined

  return {
    colors: colors && colors.length > 0 ? colors : undefined,
    sizes: sizes && sizes.length > 0 ? sizes : undefined,
    minPrice:
      parsedMin !== undefined && Number.isFinite(parsedMin) && parsedMin >= 0
        ? parsedMin
        : undefined,
    maxPrice:
      parsedMax !== undefined && Number.isFinite(parsedMax) && parsedMax > 0
        ? parsedMax
        : undefined,
    q: searchParams.q?.trim() || undefined,
  }
}
