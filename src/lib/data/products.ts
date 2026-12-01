"use server"

import { sdk } from "@lib/config"
import { sortProducts } from "@lib/util/sort-products"
import {
  applyProductFilters,
  computeProductFacets,
  ProductFacets,
  ProductFilterParams,
  SortOptions,
} from "@lib/util/product-filters"
import { HttpTypes } from "@medusajs/types"
import { getAuthHeaders, getCacheOptions } from "./cookies"
import { getRegion, retrieveRegion } from "./regions"

const bulkProductsCache = new Map<
  string,
  { products: HttpTypes.StoreProduct[]; count: number; expiresAt: number }
>()

const fullCatalogPoolCache = new Map<
  string,
  { products: HttpTypes.StoreProduct[]; expiresAt: number }
>()

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
  regionId,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductListParams
  countryCode?: string
  regionId?: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductListParams
}> => {
  if (!countryCode && !regionId) {
    throw new Error("Country code or region ID is required")
  }

  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = _pageParam === 1 ? 0 : (_pageParam - 1) * limit

  let region: HttpTypes.StoreRegion | undefined | null

  if (countryCode) {
    region = await getRegion(countryCode)
  } else {
    region = await retrieveRegion(regionId!)
  }

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  const cacheKey = `${region.id}:${offset}:${limit}:${JSON.stringify(queryParams || {})}`
  const cached = bulkProductsCache.get(cacheKey)
  if (cached && Date.now() < cached.expiresAt) {
    const nextPage = cached.count > offset + limit ? pageParam + 1 : null
    return {
      response: {
        products: cached.products,
        count: cached.count,
      },
      nextPage,
      queryParams,
    }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("products")),
    revalidate: 60,
  }

  return sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
      `/store/products`,
      {
        method: "GET",
        query: {
          limit,
          offset,
          region_id: region?.id,
          fields:
            "*variants.calculated_price,+variants.inventory_quantity,+metadata,+tags,*categories",
          ...queryParams,
        },
        headers,
        next,
      }
    )
    .then(({ products, count }) => {
      if (products && products.length > 0) {
        bulkProductsCache.set(cacheKey, {
          products,
          count,
          expiresAt: Date.now() + 60 * 1000,
        })
      }

      const nextPage = count > offset + limit ? pageParam + 1 : null

      return {
        response: {
          products,
          count,
        },
        nextPage,
        queryParams,
      }
    })
}

export async function fetchProductPoolForListing({
  queryParams,
  countryCode,
}: {
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  countryCode: string
}): Promise<HttpTypes.StoreProduct[]> {
  const region = await getRegion(countryCode)
  if (!region) return []

  const cleanQuery: Record<string, any> = { ...(queryParams || {}) }
  delete cleanQuery.limit
  delete cleanQuery.offset
  delete cleanQuery.order

  const poolKey = `${region.id}:${JSON.stringify(cleanQuery)}`
  const cachedPool = fullCatalogPoolCache.get(poolKey)
  if (cachedPool && Date.now() < cachedPool.expiresAt) {
    return cachedPool.products
  }

  const headers = {
    ...(await getAuthHeaders()),
  }
  const next = {
    ...(await getCacheOptions("products")),
    revalidate: 60,
  }

  const batchSize = 100
  const firstBatch = await sdk.client.fetch<{
    products: HttpTypes.StoreProduct[]
    count: number
  }>(`/store/products`, {
    method: "GET",
    query: {
      ...cleanQuery,
      limit: batchSize,
      offset: 0,
      region_id: region.id,
      fields:
        "*variants.calculated_price,+variants.inventory_quantity,*variants.options,*options,*variants.images,*images,+metadata,+tags,*categories",
    },
    headers,
    next,
  })

  const allProducts: HttpTypes.StoreProduct[] = [...(firstBatch.products || [])]
  const totalCount = Math.min(firstBatch.count || allProducts.length, 2000)

  if (totalCount > batchSize) {
    const offsets: number[] = []
    for (let off = batchSize; off < totalCount; off += batchSize) {
      offsets.push(off)
    }

    const chunkSize = 4
    for (let i = 0; i < offsets.length; i += chunkSize) {
      const slice = offsets.slice(i, i + chunkSize)
      const results = await Promise.all(
        slice.map((offset) =>
          sdk.client
            .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
              method: "GET",
              query: {
                ...cleanQuery,
                limit: batchSize,
                offset,
                region_id: region.id,
                fields:
                  "*variants.calculated_price,+variants.inventory_quantity,*variants.options,*options,*variants.images,*images,+metadata,+tags,*categories",
              },
              headers,
              next,
            })
            .then((r) => r.products || [])
            .catch(() => [])
        )
      )
      for (const batch of results) {
        allProducts.push(...batch)
      }
    }
  }

  const seen = new Set<string>()
  const deduped = allProducts.filter((p) => {
    if (!p?.id || seen.has(p.id)) return false
    seen.add(p.id)
    return true
  })

  if (deduped.length > 0) {
    fullCatalogPoolCache.set(poolKey, {
      products: deduped,
      expiresAt: Date.now() + 90 * 1000,
    })
  }

  return deduped
}

export const listProductsWithSort = async ({
  page = 1,
  queryParams,
  sortBy = "created_at",
  filters,
  countryCode,
}: {
  page?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  sortBy?: SortOptions
  filters?: ProductFilterParams
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  facets: ProductFacets
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  const limit = queryParams?.limit || 12
  const currentPage = Math.max(page, 1)

  const poolProducts = await fetchProductPoolForListing({
    queryParams,
    countryCode,
  })

  const facets = computeProductFacets(poolProducts, filters)
  const filteredProducts = applyProductFilters(poolProducts, filters)
  const sortedProducts = sortProducts(filteredProducts, sortBy)

  const totalFilteredCount = sortedProducts.length
  const startIndex = (currentPage - 1) * limit
  const paginatedProducts = sortedProducts.slice(startIndex, startIndex + limit)
  const nextPage =
    totalFilteredCount > startIndex + limit ? currentPage + 1 : null

  return {
    response: {
      products: paginatedProducts,
      count: totalFilteredCount,
    },
    facets,
    nextPage,
    queryParams,
  }
}
