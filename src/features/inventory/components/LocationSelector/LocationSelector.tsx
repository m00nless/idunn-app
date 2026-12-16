
import { useId } from 'react'

import {
  Archive,
  Boxes,
  CircleCheck,
  House,
  LayoutGrid,
  ListFilter,
  MapPinOff,
  Package,
  PackageX,
  Refrigerator,
  Snowflake,
  TriangleAlert,
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'

import type {
  InventoryItemData,
  InventoryLocationFilter,
} from '../../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
  STORAGE_LOCATIONS,
  UNASSIGNED_LOCATION_LABEL,
} from '../../constants/inventory.constants'

import {
  filterInventoryItems,
  getInventoryCounts,
} from '../../utils/inventory.utils'

import './LocationSelector.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface LocationSelectorProps {
  items: readonly InventoryItemData[]

  value: InventoryLocationFilter

  onChange: (
    location: InventoryLocationFilter,
  ) => void

  disabled?: boolean

  className?: string
}

/* ========================================
   LOCATION DEFINITION
   ======================================== */

interface LocationOption {
  value: InventoryLocationFilter
  label: string
  icon: LucideIcon
}

/* ========================================
   AVAILABLE LOCATIONS
   ======================================== */

const locationOptions = [
  {
    value: 'all',
    label: 'Todos',
    icon: LayoutGrid,
  },
  {
    value: 'fridge',
    label: STORAGE_LOCATIONS.fridge.label,
    icon: Refrigerator,
  },
  {
    value: 'freezer',
    label: STORAGE_LOCATIONS.freezer.label,
    icon: Snowflake,
  },
  {
    value: 'pantry',
    label: STORAGE_LOCATIONS.pantry.label,
    icon: Archive,
  },
  {
    value: 'other',
    label: STORAGE_LOCATIONS.other.label,
    icon: Boxes,
  },
  {
    value: 'unassigned',
    label: UNASSIGNED_LOCATION_LABEL,
    icon: MapPinOff,
  },
] as const satisfies readonly LocationOption[]

/* ========================================
   LOCATION SELECTOR
   FOREST PREMIUM SPACES
   ======================================== */

export function LocationSelector({
  items,
  value,
  onChange,
  disabled = false,
  className = '',
}: LocationSelectorProps) {
  const generatedId = useId()

  const headingId = `${generatedId}-heading`
  const descriptionId = `${generatedId}-description`

  /* ========================================
     LOCATION DATA

     Always calculate counts from the
     complete household inventory.
     ======================================== */

  const locations = locationOptions.map(
    (option) => {
      const locationItems =
        filterInventoryItems(items, {
          ...DEFAULT_INVENTORY_FILTERS,
          location: option.value,
        })

      return {
        ...option,
        counts: getInventoryCounts(
          locationItems,
        ),
      }
    },
  )

  const selectedLocation = locations.find(
    (location) =>
      location.value === value,
  )

  const classes = [
    'location-selector',
    disabled &&
      'location-selector--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     RENDER COMPONENT
     ======================================== */

  return (
    <section
      className={classes}
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
    >

      {/* SECTION HEADER */}

      <header className="location-selector__header">

        <div className="location-selector__heading">
          <h2 id={headingId}>
            Tus espacios
          </h2>

          <p id={descriptionId}>
            Cada cosa en su lugar.
          </p>
        </div>

        <div
          className="location-selector__brand"
          aria-hidden="true"
        >
          <House
            size={24}
            strokeWidth={1.8}
          />
        </div>

      </header>

      {/* LOCATION OPTIONS */}

      <div
        className="location-selector__grid"
        role="group"
        aria-label="Filtrar por ubicación"
      >

        {locations.map((location) => {
          const LocationIcon = location.icon

          const {
            total,
            lowStock,
            empty,
          } = location.counts

          const isSelected =
            value === location.value

          const hasProducts =
            total > 0

          const hasLowStock =
            lowStock > 0

          const hasEmptyStock =
            empty > 0

          const StatusIcon = hasLowStock
            ? TriangleAlert
            : hasProducts
              ? CircleCheck
              : Package

          const statusText = hasLowStock
            ? `${lowStock} bajo mínimos`
            : hasProducts
              ? 'Mínimos cubiertos'
              : 'Sin productos'

          const statusClass = hasLowStock
            ? 'warning'
            : hasProducts
              ? 'success'
              : 'neutral'

          const optionClasses = [
            'location-selector__option',

            isSelected &&
              'location-selector__option--selected',

            !hasProducts &&
              'location-selector__option--empty',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={location.value}
              type="button"
              className={optionClasses}
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() =>
                onChange(location.value)
              }
            >

              {/* LOCATION ICON */}

              <span className="location-selector__option-top">

                <span
                  className="location-selector__icon"
                  aria-hidden="true"
                >
                  <LocationIcon
                    strokeWidth={1.8}
                  />
                </span>

                {/* SELECTION INDICATOR */}

                <span
                  className="location-selector__selection-indicator"
                  aria-hidden="true"
                >
                  {isSelected && (
                    <CircleCheck
                      size={20}
                      strokeWidth={2}
                    />
                  )}
                </span>

              </span>

              {/* LOCATION INFORMATION */}

              <span className="location-selector__information">

                <span className="location-selector__name">
                  {location.label}
                </span>

                <span className="location-selector__count">

                  <strong>{total}</strong>

                  <span>
                    {total === 1
                      ? 'producto'
                      : 'productos'}
                  </span>

                </span>

              </span>

              {/* STOCK STATUS */}

              <span className="location-selector__statuses">

                <span
                  className={[
                    'location-selector__status',
                    `location-selector__status--${statusClass}`,
                  ].join(' ')}
                >
                  <StatusIcon
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span>{statusText}</span>
                </span>

                {hasEmptyStock && (
                  <span
                    className={[
                      'location-selector__status',
                      'location-selector__status--danger',
                    ].join(' ')}
                  >
                    <PackageX
                      size={15}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />

                    <span>
                      {empty}{' '}
                      {empty === 1
                        ? 'agotado'
                        : 'agotados'}
                    </span>
                  </span>
                )}

              </span>

            </button>
          )
        })}

      </div>

      {/* CURRENT LOCATION */}

      <div
        className="location-selector__footer"
        role="status"
        aria-atomic="true"
      >
        <ListFilter
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          Mostrando:{' '}

          <strong>
            {selectedLocation?.label ??
              'Ubicación no disponible'}
          </strong>
        </span>

      </div>

    </section>
  )
}
