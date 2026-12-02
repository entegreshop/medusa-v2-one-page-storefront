import { listProducts } from "@lib/data/products"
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
          .slice(0, 3)
          .map((img: any) => ({ id: img.id, url: img.url } as any))
      : [],
    categories: Array.isArray(p.categories)
      ? p.categories.map(
          (c: any) => ({ id: c.id, name: c.name, handle: c.handle } as any)
        )
      : [],
    variants: Array.isArray(p.variants)
      ? p.variants.slice(0, 12).map((v: any) => ({
          id: v.id,
          title: v.title,
          sku: v.sku,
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

  const categoryIds = (product.categories || [])
    .map((c: any) => c?.id)
    .filter(Boolean) as string[]

  const lightFields = "*variants.calculated_price,*images,*categories"

  // Fast, lightweight queries: same-category items + a small pool of latest items for category tabs
  const [sameCatRes, latestRes] = await Promise.all([
    categoryIds.length > 0
      ? listProducts({
          countryCode,
          queryParams: {
            category_id: categoryIds,
            limit: 16,
            is_giftcard: false,
            fields: lightFields,
          },
        })
          .then(({ response }) => response.products || [])
          .catch(() => [] as HttpTypes.StoreProduct[])
      : Promise.resolve([] as HttpTypes.StoreProduct[]),
    listProducts({
      countryCode,
      queryParams: {
        limit: 24,
        order: "-created_at",
        is_giftcard: false,
        fields: lightFields,
      },
    })
      .then(({ response }) => response.products || [])
      .catch(() => [] as HttpTypes.StoreProduct[]),
  ])

  const seen = new Set<string>([product.id])
  const merged: HttpTypes.StoreProduct[] = []

  for (const item of [...sameCatRes, ...latestRes]) {
    if (!item?.id || seen.has(item.id)) continue
    seen.add(item.id)
    merged.push(item)
  }

  if (!merged.length) {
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

  const lightProducts = merged.slice(0, 36).map(toLightProductCard)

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
    .slice(0, 8)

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
