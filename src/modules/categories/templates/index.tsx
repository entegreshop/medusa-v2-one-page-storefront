import { notFound } from "next/navigation"
import { Suspense } from "react"

import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import { ProductFilterParams, SortOptions } from "@lib/util/product-filters"
import PaginatedProducts from "@modules/store/templates/paginated-products"
import { CategoryLinkItem } from "@modules/store/components/catalog-filter-bar"
import { HttpTypes } from "@medusajs/types"

export default function CategoryTemplate({
  category,
  allCategories = [],
  sortBy,
  page,
  filters,
  countryCode,
}: {
  category: HttpTypes.StoreProductCategory
  allCategories?: CategoryLinkItem[]
  sortBy?: SortOptions
  page?: string
  filters?: ProductFilterParams
  countryCode: string
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort: SortOptions = sortBy || "created_at"

  if (!category || !countryCode) notFound()

  const parents = [] as HttpTypes.StoreProductCategory[]
  const getParents = (cat: HttpTypes.StoreProductCategory) => {
    if (cat.parent_category) {
      parents.unshift(cat.parent_category)
      getParents(cat.parent_category)
    }
  }
  getParents(category)

  const categoryIds: string[] = [category.id]
  const getChildrenIds = (cat: HttpTypes.StoreProductCategory) => {
    if (cat.category_children && cat.category_children.length > 0) {
      cat.category_children.forEach((child) => {
        categoryIds.push(child.id)
        getChildrenIds(child)
      })
    }
  }
  getChildrenIds(category)

  const breadcrumbs: Array<{ label: string; href?: string }> = [
    { label: "Ana Sayfa", href: "/" },
    ...parents.map((p) => ({ label: p.name, href: `/categories/${p.handle}` })),
    { label: category.name },
  ]

  const childCategoryLinks: CategoryLinkItem[] = (
    category.category_children || []
  ).map((c) => ({
    id: c.id,
    name: c.name,
    handle: c.handle,
  }))

  const sidebarCategories =
    childCategoryLinks.length > 0 ? childCategoryLinks : allCategories

  return (
    <Suspense
      fallback={
        <div className="content-container py-6">
          <SkeletonProductGrid
            numberOfProducts={category.products?.length ?? 8}
          />
        </div>
      }
    >
      <PaginatedProducts
        sortBy={sort}
        page={pageNumber}
        categoryId={categoryIds}
        countryCode={countryCode}
        filters={filters}
        layoutProps={{
          title: category.name,
          description: category.description,
          breadcrumbs,
          categories: sidebarCategories,
          activeCategoryHandle: category.handle,
        }}
      />
    </Suspense>
  )
}
