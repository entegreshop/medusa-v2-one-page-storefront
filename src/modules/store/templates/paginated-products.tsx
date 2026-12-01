import { listProductsWithSort } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { ProductFilterParams, SortOptions } from "@lib/util/product-filters"
import InfiniteProducts from "@modules/store/components/infinite-products"
import CatalogFilterLayout, {
  CategoryLinkItem,
} from "@modules/store/components/catalog-filter-bar"

type PaginatedProductsParams = {
  limit: number
  collection_id?: string[]
  category_id?: string[]
  id?: string[]
  order?: string
}

export default async function PaginatedProducts({
  sortBy,
  page,
  collectionId,
  categoryId,
  productsIds,
  countryCode,
  filters,
  layoutProps,
}: {
  sortBy?: SortOptions
  page: number
  collectionId?: string
  categoryId?: string | string[]
  productsIds?: string[]
  countryCode: string
  filters?: ProductFilterParams
  layoutProps?: {
    title: string
    description?: string | null
    breadcrumbs?: Array<{ label: string; href?: string }>
    categories?: CategoryLinkItem[]
    activeCategoryHandle?: string
  }
}) {
  const queryParams: PaginatedProductsParams = {
    limit: 12,
  }

  if (collectionId) {
    queryParams["collection_id"] = [collectionId]
  }

  if (categoryId) {
    queryParams["category_id"] = Array.isArray(categoryId)
      ? categoryId
      : [categoryId]
  }

  if (productsIds) {
    queryParams["id"] = productsIds
  }

  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const effectiveSort: SortOptions = sortBy || "created_at"

  const {
    response: { products, count },
    facets,
  } = await listProductsWithSort({
    page: Math.max(page || 1, 1),
    queryParams,
    sortBy: effectiveSort,
    filters,
    countryCode,
  })

  const grid = (
    <InfiniteProducts
      initialProducts={products}
      count={count}
      region={region}
      countryCode={countryCode}
      categoryId={categoryId}
      collectionId={collectionId}
      productsIds={productsIds}
      sortBy={effectiveSort}
      filters={filters}
    />
  )

  if (!layoutProps) {
    return grid
  }

  return (
    <CatalogFilterLayout
      title={layoutProps.title}
      description={layoutProps.description}
      breadcrumbs={layoutProps.breadcrumbs}
      categories={layoutProps.categories}
      activeCategoryHandle={layoutProps.activeCategoryHandle}
      facets={facets}
      totalCount={count}
      sortBy={effectiveSort}
      filters={filters}
    >
      {grid}
    </CatalogFilterLayout>
  )
}
