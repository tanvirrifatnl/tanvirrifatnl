'use client'

import { useMemo, useState, useCallback } from 'react'
import ArchiveFilters, {
  type FilterField,
  type FilterValues,
} from '@/components/frontend/ui/ArchiveFilters'
import ArchiveLayout from '@/components/frontend/layout/ArchiveLayout'
import PropertyCard from '@/components/frontend/ui/PropertyCard/PropertyCard'
import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'

type PropertyType =
  | 'single_family'
  | 'duplex'
  | 'triplex'
  | 'multi_unit'
  | 'condo'
  | 'townhouse'
  | 'recreational'
  | 'land'
  | 'commercial'
  | '2_apartment_detached'
  | '2_apartment'
  | 'custom'

export type ListingArchiveProperty = PropertyCardData & {
  city: string | null
  listingStatus: 'active' | 'pending'
  propertyType: PropertyType
  customPropertyType?: string | null
  propertyStyle?: string | null
}

type Props = {
  properties: ListingArchiveProperty[]
  savedIds?: number[]
}

const PAGE_SIZE = 9

const initialFilters: FilterValues = {
  search: '',
  listingType: '',
  listingStatus: '',
  propertyType: '',
  city: '',
  minBedrooms: '',
  minBathrooms: '',
  minPrice: '',
  maxPrice: '',
}

const propertyTypeLabels: Record<PropertyType, string> = {
  single_family: 'Single Family',
  duplex: 'Duplex',
  triplex: 'Triplex',
  multi_unit: 'Multi-Unit',
  condo: 'Condo',
  townhouse: 'Townhouse',
  recreational: 'Recreational',
  land: 'Land',
  commercial: 'Commercial',
  '2_apartment_detached': '2 Apartment Detached',
  '2_apartment': '2 Apartment',
  custom: 'Custom',
}

const listingTypeLabels: Record<string, string> = {
  for_sale: 'For Sale',
  for_rent: 'For Rent',
}

const statusLabels: Record<ListingArchiveProperty['listingStatus'], string> = {
  active: 'Active',
  pending: 'Coming Soon',
}

function getPropertyTypeLabel(
  property: Pick<ListingArchiveProperty, 'customPropertyType' | 'propertyType'>,
) {
  if (property.propertyType === 'custom' && property.customPropertyType?.trim()) {
    return property.customPropertyType.trim()
  }

  return propertyTypeLabels[property.propertyType]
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

export default function ListingArchive({ properties, savedIds = [] }: Props) {
  const [filters, setFilters] = useState<FilterValues>(initialFilters)
  const [page, setPage] = useState(1)
  const [savedSet, setSavedSet] = useState(() => new Set(savedIds))

  const handleFavoriteChange = useCallback(async (propertyId: number, isNowSaved: boolean) => {
    setSavedSet((prev) => {
      const next = new Set(prev)
      if (isNowSaved) next.add(propertyId)
      else next.delete(propertyId)
      return next
    })

    try {
      let res: Response

      if (isNowSaved) {
        res = await fetch('/api/saved-listings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId }),
        })
      } else {
        res = await fetch('/api/saved-listings', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId }),
        })
      }

      if (!res.ok) {
        throw new Error('Failed to update saved listing.')
      }
    } catch {
      setSavedSet((prev) => {
        const next = new Set(prev)
        if (!isNowSaved) next.add(propertyId)
        else next.delete(propertyId)
        return next
      })

      throw new Error('Failed to update saved listing.')
    }
  }, [])

  const options = useMemo(
    () => ({
      cities: getUniqueValues(properties.map((property) => property.city)),
      listingTypes: getUniqueValues(properties.map((property) => property.listingType)),
      statuses: getUniqueValues(properties.map((property) => property.listingStatus)),
      propertyTypes: getUniqueValues(properties.map((property) => property.propertyType)),
      bedrooms: getUniqueValues(properties.map((property) => property.bedrooms)),
      bathrooms: getUniqueValues(properties.map((property) => property.bathrooms)),
    }),
    [properties],
  )

  const customPropertyTypeLabels = useMemo(
    () =>
      getUniqueValues(
        properties
          .filter((property) => property.propertyType === 'custom')
          .map((property) => property.customPropertyType?.trim() || null),
      ),
    [properties],
  )

  const customPropertyTypeFilterLabel =
    customPropertyTypeLabels.length === 1 ? customPropertyTypeLabels[0] : propertyTypeLabels.custom

  // Field config drives both the filter bar UI and is the single source of truth
  // for which selects appear in the primary bar vs. the "More filters" panel.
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
        key: 'listingStatus',
        label: 'Status',
        placeholder: 'All Status',
        primary: true,
        options: options.statuses.map((status) => ({
          value: status,
          label: statusLabels[status],
        })),
      },
      {
        type: 'select',
        key: 'propertyType',
        label: 'Property type',
        placeholder: 'All Types',
        primary: true,
        options: options.propertyTypes.map((type) => ({
          value: type,
          label: type === 'custom' ? customPropertyTypeFilterLabel : propertyTypeLabels[type],
        })),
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
        options: options.listingTypes.map((type) => ({
          value: type,
          label: listingTypeLabels[type] ?? type,
        })),
      },
      {
        type: 'select',
        key: 'minBedrooms',
        label: 'Bedrooms',
        placeholder: 'All Beds',
        options: options.bedrooms.map((bedrooms) => ({
          value: String(bedrooms),
          label: `${bedrooms}+ beds`,
        })),
      },
      {
        type: 'select',
        key: 'minBathrooms',
        label: 'Bathrooms',
        placeholder: 'All Baths',
        options: options.bathrooms.map((bathrooms) => ({
          value: String(bathrooms),
          label: `${bathrooms}+ baths`,
        })),
      },
      {
        type: 'price-range',
        minKey: 'minPrice',
        maxKey: 'maxPrice',
        label: 'Price',
      },
    ],
    [customPropertyTypeFilterLabel, options],
  )

  const filteredProperties = useMemo(() => {
    const minPrice = getNumber(filters.minPrice)
    const maxPrice = getNumber(filters.maxPrice)
    const minBedrooms = filters.minBedrooms ? Number(filters.minBedrooms) : null
    const minBathrooms = filters.minBathrooms ? Number(filters.minBathrooms) : null
    const search = filters.search.trim().toLowerCase()

    return properties.filter((property) => {
      const searchable = [
        property.title,
        property.address,
        property.city,
        getPropertyTypeLabel(property),
        listingTypeLabels[property.listingType],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        (!search || searchable.includes(search)) &&
        (!filters.listingType || property.listingType === filters.listingType) &&
        (!filters.listingStatus || property.listingStatus === filters.listingStatus) &&
        (!filters.propertyType || property.propertyType === filters.propertyType) &&
        (!filters.city || property.city === filters.city) &&
        (minBedrooms === null || (property.bedrooms ?? 0) >= minBedrooms) &&
        (minBathrooms === null || (property.bathrooms ?? 0) >= minBathrooms) &&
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
    setPage(1) // reset to first page whenever filters change
  }

  function resetFilters() {
    setFilters(initialFilters)
    setPage(1)
  }

  return (
    <ArchiveLayout
      eyebrow="Properties"
      title="Find Your Next Home"
      subtitle="Browse active and coming-soon listings with practical filters for location, property type, price, bedrooms, and bathrooms."
      filters={
        <ArchiveFilters
          fields={fields}
          values={filters}
          onChange={updateFilter}
          onClear={resetFilters}
          hasActiveFilters={hasActiveFilters}
          resultLabel={`${filteredProperties.length} listings`}
          ariaLabel="Listing filters"
        />
      }
      isEmpty={filteredProperties.length === 0}
      emptyState={{
        title: 'No listings match those filters',
        description:
          'Try widening the price range, clearing the city, or searching for a different property type.',
      }}
      onResetFilters={resetFilters}
      page={currentPage}
      totalPages={totalPages}
      onPageChange={setPage}
    >
      {paginatedProperties.map((property) => (
        <PropertyCard
          key={property.id}
          property={{ ...property, isSaved: savedSet.has(property.id) }}
          onFavoriteChangeAction={handleFavoriteChange}
        />
      ))}
    </ArchiveLayout>
  )
}
