import { fetchProductPoolForListing } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { HttpTypes } from "@medusajs/types"
import CategoryRelatedProducts, {
  RelatedCategoryTabItem,
} from "./category-related-products"

type RelatedProductsProps = {
  product: HttpTypes.StoreProduct
  countryCode: string
}

function toLightProductCard(
  p: HttpTypes.StoreProduct
): HttpTypes.StoreProduct {
  return {
    id: p.id,
    title: p.title,
    subtitle: p.subtitle,
    handle: p.handle,
    thumbnail: p.thumbnail,
    images: Array.isArray(p.images)
      ? p.images
          .slice(0, 4)
          .map((img: any) => ({ id: img.id, url: img.url } as any))
      : [],
    categories: Array.isArray(p.categories)
      ? p.categories.map(
          (c: any) => ({ id: c.id, name: c.name, handle: c.handle } as any)
        )
      : [],
    options: Array.isArray(p.options)
      ? p.options.map((o: any) => ({
          id: o.id,
          title: o.title,
          values: Array.isArray(o.values)
            ? o.values.map((v: any) => ({ id: v.id, value: v.value }))
            : [],
        }))
      : [],
    variants: Array.isArray(p.variants)
      ? p.variants.map((v: any) => ({
          id: v.id,
          title: v.title,
          sku: v.sku,
          manage_inventory: v.manage_inventory,
          allow_backorder: v.allow_backorder,
          inventory_quantity: v.inventory_quantity,
          options: Array.isArray(v.options)
            ? v.options.map((vo: any) => ({
                id: vo.id,
                option_id: vo.option_id,
                value: vo.value,
              }))
            : [],
          calculated_price: v.calculated_price
            ? {
                calculated_amount: v.calculated_price.calculated_amount,
                original_amount: v.calculated_price.original_amount,
                currency_code: v.calculated_price.currency_code,
                calculated_price: v.calculated_price.calculated_price
                  ? {
                      price_list_type:
                        v.calculated_price.calculated_price.price_list_type,
                    }
                  : undefined,
              }
            : undefined,
        }))
      : [],
  } as unknown as HttpTypes.StoreProduct
}

export default async function RelatedProducts({
  product,
  countryCode,
}: RelatedProductsProps) {
  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const catalogPool = await fetchProductPoolForListing({
    countryCode,
  }).catch(() => [])

  const candidates = catalogPool.filter((p) => p.id !== product.id)

  if (!candidates.length) {
    return null
  }

  const productCategoryHandles = new Set(
    (product.categories || [])
      .map((c: any) => c?.handle)
      .filter(Boolean) as string[]
  )

  const primaryCategory = product.categories?.[0] as
    | { id: string; name: string; handle: string }
    | undefined

  // Prioritize same-category products first, then other products
  const sameCategoryProducts = candidates.filter((p) =>
    (p.categories || []).some(
      (c: any) => c?.handle && productCategoryHandles.has(c.handle)
    )
  )
  const otherProducts = candidates.filter(
    (p) =>
      !(p.categories || []).some(
        (c: any) => c?.handle && productCategoryHandles.has(c.handle)
      )
  )

  const orderedPool = [...sameCategoryProducts, ...otherProducts].slice(0, 80)
  const lightProducts = orderedPool.map(toLightProductCard)

  // Build category tabs from the ordered pool
  const tabCountMap = new Map<string, { name: string; count: number }>()
  for (const p of lightProducts) {
    for (const c of (p.categories || []) as any[]) {
      if (!c?.handle || !c?.name) continue
      const existing = tabCountMap.get(c.handle)
      if (existing) {
        existing.count += 1
      } else {
        tabCountMap.set(c.handle, { name: c.name, count: 1 })
      }
    }
  }

  const sortedCategoryTabs: RelatedCategoryTabItem[] = Array.from(
    tabCountMap.entries()
  )
    .map(([handle, info]) => ({ handle, name: info.name, count: info.count }))
    .sort((a, b) => {
      const aPrimary = productCategoryHandles.has(a.handle) ? 1 : 0
      const bPrimary = productCategoryHandles.has(b.handle) ? 1 : 0
      if (aPrimary !== bPrimary) return bPrimary - aPrimary
      return b.count - a.count
    })
    .slice(0, 10)

  const tabs: RelatedCategoryTabItem[] = [
    { handle: "tumu", name: "Tüm Öneriler", count: lightProducts.length },
    ...sortedCategoryTabs,
  ]

  return (
    <div className="product-page-constraint">
      <CategoryRelatedProducts
        primaryCategoryName={primaryCategory?.name || null}
        primaryCategoryHandle={primaryCategory?.handle || null}
        products={lightProducts}
        tabs={tabs}
        region={region}
      />
    </div>
  )
}
