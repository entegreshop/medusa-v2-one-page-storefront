import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCollectionByHandle, listCollections } from "@lib/data/collections"
import { listCategories } from "@lib/data/categories"
import { listRegions } from "@lib/data/regions"
import { StoreCollection, StoreRegion } from "@medusajs/types"
import CollectionTemplate from "@modules/collections/templates"
import {
  parseFilterSearchParams,
  SortOptions,
} from "@lib/util/product-filters"

type Props = {
  params: Promise<{ handle: string; countryCode: string }>
  searchParams: Promise<{
    page?: string
    sortBy?: SortOptions
    color?: string
    size?: string
    minPrice?: string
    maxPrice?: string
    q?: string
  }>
}

export const PRODUCT_LIMIT = 12

export async function generateStaticParams() {
  try {
    const { collections } = await listCollections({
      fields: "*products",
    })

    if (!collections) {
      return []
    }

    const countryCodes = await listRegions().then(
      (regions: StoreRegion[]) =>
        regions
          ?.map((r) => r.countries?.map((c) => c.iso_2))
          .flat()
          .filter(Boolean) as string[]
    )

    const collectionHandles = collections.map(
      (collection: StoreCollection) => collection.handle
    )

    const staticParams = countryCodes
      ?.map((countryCode: string) =>
        collectionHandles.map((handle: string | undefined) => ({
          countryCode,
          handle,
        }))
      )
      .flat()

    return staticParams
  } catch (error) {
    return []
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const collection = await getCollectionByHandle(params.handle)

  if (!collection) {
    notFound()
  }

  const metadata = {
    title: `${collection.title} | Çizgi Butik`,
    description: `${collection.title} koleksiyonu - Çizgi Butik`,
  } as Metadata

  return metadata
}

export default async function CollectionPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const { sortBy, page } = searchParams
  const filters = parseFilterSearchParams(searchParams)

  const [collection, allCats] = await Promise.all([
    getCollectionByHandle(params.handle).then(
      (col: StoreCollection) => col
    ),
    listCategories().catch(() => []),
  ])

  if (!collection) {
    notFound()
  }

  const topCategories = (allCats || [])
    .filter((c: any) => !c.parent_category_id && c.handle)
    .map((c: any) => ({ id: c.id, name: c.name, handle: c.handle }))

  return (
    <CollectionTemplate
      collection={collection}
      allCategories={topCategories}
      page={page}
      sortBy={sortBy}
      filters={filters}
      countryCode={params.countryCode}
    />
  )
}
