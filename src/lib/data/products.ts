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

const inFlightPoolPromises = new Map<
  string,
  Promise<HttpTypes.StoreProduct[]>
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
    revalidate: 120,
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
          expiresAt: Date.now() + 120 * 1000,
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

  const existingInFlight = inFlightPoolPromises.get(poolKey)
  if (existingInFlight) {
    return existingInFlight
  }

  const fetchTask = (async (): Promise<HttpTypes.StoreProduct[]> => {
    try {
      const headers = {
        ...(await getAuthHeaders()),
      }
      const next = {
        ...(await getCacheOptions("products")),
        revalidate: 300,
      }

      // Lightweight field projection to keep PostgreSQL & Medusa response fast (<300ms)
      const lightFields =
        "*variants.calculated_price,*options,*images,*categories"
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
          fields: lightFields,
        },
        headers,
        next,
      })

      const allProducts: HttpTypes.StoreProduct[] = [
        ...(firstBatch.products || []),
      ]
      const totalCount = Math.min(firstBatch.count || allProducts.length, 300)

      if (totalCount > batchSize) {
        const offsets: number[] = []
        for (let off = batchSize; off < totalCount; off += batchSize) {
          offsets.push(off)
        }

        // Fetch at most 2 extra batches sequentially so we never flood the backend DB pool
        for (const offset of offsets) {
          const batch = await sdk.client
            .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
              method: "GET",
              query: {
                ...cleanQuery,
                limit: batchSize,
                offset,
                region_id: region.id,
                fields: lightFields,
              },
              headers,
              next,
            })
            .then((r) => r.products || [])
            .catch(() => [])
          allProducts.push(...batch)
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
          expiresAt: Date.now() + 300 * 1000,
        })
      }

      return deduped
    } catch (error) {
      console.error("[fetchProductPoolForListing] Error:", error)
      return cachedPool?.products || []
    } finally {
      inFlightPoolPromises.delete(poolKey)
    }
  })()

  inFlightPoolPromises.set(poolKey, fetchTask)
  return fetchTask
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
