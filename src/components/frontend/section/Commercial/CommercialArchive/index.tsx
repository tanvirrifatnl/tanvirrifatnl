'use client'

import { useMemo, useState } from 'react'
import ArchiveFilters, {
  type FilterField,
  type FilterValues,
} from '@/components/frontend/ui/ArchiveFilters'
import ArchiveLayout from '@/components/frontend/layout/ArchiveLayout'
import PropertyCard from '@/components/frontend/ui/PropertyCard/PropertyCard'
import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'

export type CommercialArchiveProperty = PropertyCardData & {
  city: string | null
  listingStatus: 'active' | 'pending'
  propertyType: 'commercial'
}

type Props = {
  properties: CommercialArchiveProperty[]
}

const PAGE_SIZE = 9

const initialFilters: FilterValues = {
  search: '',
  listingType: '',
  city: '',
  minPrice: '',
  maxPrice: '',
}

const listingTypeLabels: Record<string, string> = {
  for_sale: 'For Sale',
  for_rent: 'For Rent',
}

function getNumber(value: string) {
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function getUniqueValues<T extends string | number>(values: Array<T | null | undefined>) {
  return Array.from(
    new Set(values.filter((value): value is T => value !== null && value !== undefined)),
  ).sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }))
}

export default function CommercialArchive({ properties }: Props) {
  const [filters, setFilters] = useState<FilterValues>(initialFilters)
  const [page, setPage] = useState(1)

  const options = useMemo(
    () => ({
      cities: getUniqueValues(properties.map((property) => property.city)),
      listingTypes: getUniqueValues(properties.map((property) => property.listingType)),
    }),
    [properties],
  )

  const fields: FilterField[] = useMemo(
    () => [
      {
        type: 'search',
        key: 'search',
        label: 'Search',
        placeholder: 'Address, city, or property name',
        primary: true,
      },
      {
        type: 'select',
        key: 'city',
        label: 'City',
        placeholder: 'All Cities',
        primary: true,
        options: options.cities.map((city) => ({ value: city, label: city })),
      },
      {
        type: 'select',
        key: 'listingType',
        label: 'Listing type',
        placeholder: 'All Types',
        primary: true,
        options: options.listingTypes.map((type) => ({
          value: type,
          label: listingTypeLabels[type] ?? type,
        })),
      },
      {
        type: 'price-range',
        minKey: 'minPrice',
        maxKey: 'maxPrice',
        label: 'Price',
      },
    ],
    [options],
  )

  const filteredProperties = useMemo(() => {
    const minPrice = getNumber(filters.minPrice)
    const maxPrice = getNumber(filters.maxPrice)
    const search = filters.search.trim().toLowerCase()

    return properties.filter((property) => {
      const searchable = [
        property.title,
        property.address,
        property.city,
        listingTypeLabels[property.listingType],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        (!search || searchable.includes(search)) &&
        (!filters.listingType || property.listingType === filters.listingType) &&
        (!filters.city || property.city === filters.city) &&
        (minPrice === null || property.price >= minPrice) &&
        (maxPrice === null || property.price <= maxPrice)
      )
    })
  }, [filters, properties])

  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedProperties = filteredProperties.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const hasActiveFilters = JSON.stringify(filters) !== JSON.stringify(initialFilters)

  function updateFilter(key: string, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  function resetFilters() {
    setFilters(initialFilters)
    setPage(1)
  }

  return (
    <ArchiveLayout
      eyebrow="Commercial"
      title="Commercial Properties"
      subtitle="Explore commercial real estate opportunities including retail, office, industrial, and mixed-use properties."
      filters={
        <ArchiveFilters
          fields={fields}
          values={filters}
          onChange={updateFilter}
          onClear={resetFilters}
          hasActiveFilters={hasActiveFilters}
          resultLabel={`${filteredProperties.length} listings`}
          ariaLabel="Commercial property filters"
        />
      }
      isEmpty={filteredProperties.length === 0}
      emptyState={{
        title: 'No commercial listings match those filters',
        description: 'Try widening the price range or clearing the city to see more available properties.',
      }}
      onResetFilters={resetFilters}
      page={currentPage}
      totalPages={totalPages}
      onPageChange={setPage}
    >
      {paginatedProperties.map((property) => (
        <PropertyCard key={property.id} property={property} href={`/commercial/${property.slug}`} />
      ))}
    </ArchiveLayout>
  )
}
