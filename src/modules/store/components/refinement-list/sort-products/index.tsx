"use client"

import FilterRadioGroup from "@modules/common/components/filter-radio-group"
import { SORT_OPTIONS_LIST, SortOptions } from "@lib/util/product-filters"

export type { SortOptions }

type SortProductsProps = {
  sortBy: SortOptions
  setQueryParams: (name: string, value: SortOptions) => void
  "data-testid"?: string
}

const SortProducts = ({
  "data-testid": dataTestId,
  sortBy,
  setQueryParams,
}: SortProductsProps) => {
  const handleChange = (value: SortOptions) => {
    setQueryParams("sortBy", value)
  }

  return (
    <FilterRadioGroup
      title="Sırala"
      items={SORT_OPTIONS_LIST.map((o) => ({ value: o.value, label: o.label }))}
      value={sortBy}
      handleChange={handleChange}
      data-testid={dataTestId}
    />
  )
}

export default SortProducts
