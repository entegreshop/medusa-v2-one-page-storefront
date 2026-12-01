import { HttpTypes } from "@medusajs/types"
import { SortOptions } from "@lib/util/product-filters"

interface ScoredProduct extends HttpTypes.StoreProduct {
  _minPrice?: number
  _bestsellerScore?: number
}

function getMinCalculatedAmount(product: HttpTypes.StoreProduct): number {
  if (!product.variants || product.variants.length === 0) return Infinity
  const valid = product.variants
    .map((v: any) => Number(v?.calculated_price?.calculated_amount || 0))
    .filter((n) => n > 0)
  return valid.length > 0 ? Math.min(...valid) : Infinity
}

function computeBestsellerScore(product: HttpTypes.StoreProduct): number {
  let score = 0
  const meta = (product.metadata || {}) as Record<string, any>

  if (typeof meta.sales_count === "number") {
    score += meta.sales_count * 10
  }

  const v = product.variants?.[0] as any
  const calc = Number(v?.calculated_price?.calculated_amount || 0)
  const orig = Number(v?.calculated_price?.original_amount || 0)
  if (orig > calc && calc > 0) {
    const pct = Math.round(((orig - calc) / orig) * 100)
    score += Math.min(pct, 60) * 2
  }

  const imageCount = (product.images?.length || 0) + (product.thumbnail ? 1 : 0)
  score += Math.min(imageCount, 6) * 8

  const titleLower = (product.title || "").toLocaleLowerCase("tr-TR")
  if (
    titleLower.includes("elbise") ||
    titleLower.includes("takım") ||
    titleLower.includes("kaban") ||
    titleLower.includes("ceket") ||
    titleLower.includes("trençkot")
  ) {
    score += 20
  }

  const id = String(product.id || "")
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  score += Math.abs(hash) % 97

  return score
}

export function sortProducts(
  products: HttpTypes.StoreProduct[],
  sortBy: SortOptions
): HttpTypes.StoreProduct[] {
  const sortedProducts = [...products] as ScoredProduct[]

  if (sortBy === "price_asc" || sortBy === "price_desc") {
    sortedProducts.forEach((product) => {
      product._minPrice = getMinCalculatedAmount(product)
    })

    sortedProducts.sort((a, b) => {
      const pa = a._minPrice ?? Infinity
      const pb = b._minPrice ?? Infinity
      if (pa === Infinity && pb === Infinity) return 0
      if (pa === Infinity) return 1
      if (pb === Infinity) return -1
      const diff = pa - pb
      return sortBy === "price_asc" ? diff : -diff
    })
    return sortedProducts
  }

  if (sortBy === "bestsellers") {
    sortedProducts.forEach((product) => {
      product._bestsellerScore = computeBestsellerScore(product)
    })
    sortedProducts.sort(
      (a, b) => (b._bestsellerScore || 0) - (a._bestsellerScore || 0)
    )
    return sortedProducts
  }

  if (sortBy === "title_asc") {
    sortedProducts.sort((a, b) =>
      String(a.title || "").localeCompare(String(b.title || ""), "tr-TR")
    )
    return sortedProducts
  }

  // Default: "created_at" (En Yeniler)
  sortedProducts.sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0
    return tb - ta
  })

  return sortedProducts
}
