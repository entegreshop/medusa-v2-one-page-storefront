import { Suspense } from "react"

import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import { ProductFilterParams, SortOptions } from "@lib/util/product-filters"
import PaginatedProducts from "@modules/store/templates/paginated-products"
import { CategoryLinkItem } from "@modules/store/components/catalog-filter-bar"
import { HttpTypes } from "@medusajs/types"

export default function CollectionTemplate({
  sortBy,
  collection,
  allCategories = [],
  page,
  filters,
  countryCode,
}: {
  sortBy?: SortOptions
  collection: HttpTypes.StoreCollection
  allCategories?: CategoryLinkItem[]
  page?: string
  filters?: ProductFilterParams
  countryCode: string
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort: SortOptions = sortBy || "created_at"

  return (
    <Suspense
      fallback={
        <div className="content-container py-6">
          <SkeletonProductGrid
            numberOfProducts={collection.products?.length ?? 8}
          />
        </div>
      }
    >
      <PaginatedProducts
        sortBy={sort}
        page={pageNumber}
        collectionId={collection.id}
        countryCode={countryCode}
        filters={filters}
        layoutProps={{
          title: collection.title,
          breadcrumbs: [
            { label: "Ana Sayfa", href: "/" },
            { label: "Koleksiyonlar", href: "/store" },
            { label: collection.title },
          ],
          categories: allCategories,
        }}
      />
    </Suspense>
  )
}
