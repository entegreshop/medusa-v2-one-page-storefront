import { Suspense } from "react"

import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import { ProductFilterParams, SortOptions } from "@lib/util/product-filters"
import { CategoryLinkItem } from "@modules/store/components/catalog-filter-bar"
import PaginatedProducts from "./paginated-products"

const StoreTemplate = ({
  sortBy,
  page,
  filters,
  allCategories = [],
  countryCode,
}: {
  sortBy?: SortOptions
  page?: string
  filters?: ProductFilterParams
  allCategories?: CategoryLinkItem[]
  countryCode: string
}) => {
  const pageNumber = page ? parseInt(page) : 1
  const sort: SortOptions = sortBy || "created_at"

  return (
    <Suspense
      fallback={
        <div className="content-container py-6">
          <SkeletonProductGrid />
        </div>
      }
    >
      <PaginatedProducts
        sortBy={sort}
        page={pageNumber}
        countryCode={countryCode}
        filters={filters}
        layoutProps={{
          title: "Tüm Ürünler",
          description:
            "Çizgi Butik yeni sezon kadın giyim koleksiyonunu beden, renk ve fiyat filtreleriyle keşfedin.",
          breadcrumbs: [
            { label: "Ana Sayfa", href: "/" },
            { label: "Tüm Ürünler" },
          ],
          categories: allCategories,
        }}
      />
    </Suspense>
  )
}

export default StoreTemplate
