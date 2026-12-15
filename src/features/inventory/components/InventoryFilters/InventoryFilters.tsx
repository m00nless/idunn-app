
import { useId } from 'react'

import {
  CircleCheck,
  LayoutGrid,
  PackageX,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  TriangleAlert,
  X,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Input } from '../../../../shared/components/Input'

import type {
  ProductCategory,
} from '../../../../shared/types/product.types'

import type {
  InventoryItemData,
  InventoryFilterValues,
  InventoryStockFilter,
  InventoryCategoryFilter,
} from '../../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
} from '../../constants/inventory.constants'

import {
  filterInventoryItems,
  getInventoryCounts,
  getInventoryActiveFilterCount,
} from '../../utils/inventory.utils'

import './InventoryFilters.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface InventoryFiltersProps {
  items: readonly InventoryItemData[]

  categories: readonly ProductCategory[]

  filters: InventoryFilterValues

  onChange: (
    filters: InventoryFilterValues,
  ) => void

  disabled?: boolean

  className?: string
}

/* ========================================
   STOCK FILTER OPTIONS
   ======================================== */

const stockOptions = [
  {
    value: 'all',
    label: 'Todos',
    icon: LayoutGrid,
  },
  {
    value: 'low',
    label: 'Stock bajo',
    icon: TriangleAlert,
  },
  {
    value: 'empty',
    label: 'Agotados',
    icon: PackageX,
  },
  {
    value: 'sufficient',
    label: 'Suficiente',
    icon: CircleCheck,
  },
] as const

/* ========================================
   CATEGORY SELECT ADAPTER

   Preserve discriminated union.
   ======================================== */

function encodeCategoryFilter(
  category: InventoryCategoryFilter,
): string {
  if (category.kind === 'category') {
    return `category:${category.categoryId}`
  }

  return category.kind
}

function decodeCategoryFilter(
  value: string,
): InventoryCategoryFilter {
  if (value === 'unassigned') {
    return {
      kind: 'unassigned',
    }
  }

  if (value.startsWith('category:')) {
    const categoryId =
      value.slice('category:'.length)

    if (categoryId) {
      return {
        kind: 'category',
        categoryId,
      }
    }
  }

  return {
    kind: 'all',
  }
}

/* ========================================
   INVENTORY FILTERS
   FOREST PREMIUM
   ======================================== */

export function InventoryFilters({
  items,
  categories,
  filters,
  onChange,

  disabled = false,

  className = '',
}: InventoryFiltersProps) {
  const generatedId = useId()

  const headingId =
    `${generatedId}-heading`

  const searchId =
    `${generatedId}-search`

  const categoryId =
    `${generatedId}-category`

  /* ========================================
     LOCATION-SCOPED COUNTS

     Counts are independent of search,
     category and stock filters.
     ======================================== */

  const locationItems =
    filterInventoryItems(items, {
      ...DEFAULT_INVENTORY_FILTERS,

      location: filters.location,
    })

  const counts =
    getInventoryCounts(locationItems)

  const stockCounts: Record<
    InventoryStockFilter,
    number
  > = {
    all: counts.total,

    low: counts.lowStock,

    empty: counts.empty,

    sufficient: counts.sufficient,
  }

  /* ========================================
     VISIBLE ITEMS
     ======================================== */

  const visibleCount =
    filterInventoryItems(
      items,
      filters,
    ).length

  const activeFilterCount =
    getInventoryActiveFilterCount(
      filters,
    )

  const hasActiveFilters =
    activeFilterCount > 0

  /* ========================================
     AVAILABLE CATEGORIES

     Keep categories from the entire
     household inventory.

     Also preserve the selected category
     if its last product disappears.
     ======================================== */

  const categoryIds = new Set(
    items.flatMap((item) =>
      item.product.categoryId === null
        ? []
        : [item.product.categoryId],
    ),
  )

  if (filters.category.kind === 'category') {
    categoryIds.add(
      filters.category.categoryId,
    )
  }

  const categoryNames = new Map(
    categories.map((category) => [
      category.id,
      category.name,
    ]),
  )

  for (const item of items) {
    const id = item.product.categoryId

    if (
      id !== null &&
      item.categoryName &&
      !categoryNames.has(id)
    ) {
      categoryNames.set(
        id,
        item.categoryName,
      )
    }
  }

  const availableCategories =
    Array.from(categoryIds)
      .map((id) => ({
        id,

        name:
          categoryNames.get(id) ??
          'Categoría no disponible',
      }))
      .sort((a, b) =>
        a.name.localeCompare(
          b.name,
          'es',
        ),
      )

  /* ========================================
     UNASSIGNED CATEGORY
     ======================================== */

  const hasUnassignedCategories =
    items.some(
      (item) =>
        item.product.categoryId === null,
    ) ||
    filters.category.kind ===
      'unassigned'

  /* ========================================
     FILTER ACTIONS
     ======================================== */

  function updateFilters(
    changes: Partial<InventoryFilterValues>,
  ) {
    if (disabled) {
      return
    }

    onChange({
      ...filters,
      ...changes,
    })
  }

  function clearFilters() {
    if (disabled) {
      return
    }

    onChange({
      ...DEFAULT_INVENTORY_FILTERS,
      category: { kind: 'all' },
    })
  }

  const classes = [
    'inventory-filters',

    disabled &&
      'inventory-filters--disabled',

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
    >
      <Card
        padding="md"
        className="inventory-filters__card"
      >

        {/* HEADER */}

        <header className="inventory-filters__header">

          <div
            className="inventory-filters__icon"
            aria-hidden="true"
          >
            <SlidersHorizontal
              size={23}
              strokeWidth={1.8}
            />
          </div>

          <div className="inventory-filters__heading">

            <h2 id={headingId}>
              Explorar despensa
            </h2>

            <p>
              Encuentra lo que necesitas.
            </p>

          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="inventory-filters__clear"
              onClick={clearFilters}
              disabled={disabled}
              aria-label={`Limpiar todos los filtros (${activeFilterCount} activos)`}
            >
              <RotateCcw
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span>
                Limpiar ({activeFilterCount})
              </span>

            </button>
          )}

        </header>

        {/* SEARCH */}

        <div className="inventory-filters__search">

          <Input
            id={searchId}
            type="search"
            aria-label="Buscar productos de la despensa"
            placeholder="Nombre, categoría o código de barras..."
            value={filters.query}
            onChange={(event) =>
              updateFilters({
                query: event.target.value,
              })
            }
            leftIcon={
              <Search
                size={19}
                strokeWidth={1.8}
              />
            }
            autoComplete="off"
            disabled={disabled}
            fullWidth
          />

          {filters.query.length > 0 && (
            <button
              type="button"
              className="inventory-filters__search-clear"
              aria-label="Borrar búsqueda"
              disabled={disabled}
              onClick={() =>
                updateFilters({
                  query: '',
                })
              }
            >
              <X
                size={18}
                strokeWidth={2}
                aria-hidden="true"
              />
            </button>
          )}

        </div>

        {/* STOCK FILTERS */}

        <div
          className="inventory-filters__stock"
          role="group"
          aria-label="Filtrar por estado de existencias"
        >

          {stockOptions.map((option) => {
            const StockIcon = option.icon

            const isSelected =
              filters.stock === option.value

            const optionClasses = [
              'inventory-filters__stock-option',

              `inventory-filters__stock-option--${option.value}`,

              isSelected &&
                'inventory-filters__stock-option--selected',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <button
                key={option.value}
                type="button"
                className={optionClasses}
                aria-pressed={isSelected}
                disabled={disabled}
                onClick={() =>
                  updateFilters({
                    stock: option.value,
                  })
                }
              >

                <StockIcon
                  size={18}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className="inventory-filters__stock-icon"
                />

                <span className="inventory-filters__stock-label">
                  {option.label}
                </span>

                <span className="inventory-filters__stock-count">
                  {stockCounts[option.value]}
                </span>

              </button>
            )
          })}

        </div>

        {/* CATEGORY FILTER */}

        <div className="inventory-filters__category">

          <label htmlFor={categoryId}>
            Categoría
          </label>

          <div className="inventory-filters__select-control">

            <Tag
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
              className="inventory-filters__select-icon"
            />

            <select
              id={categoryId}
              value={
                encodeCategoryFilter(
                  filters.category,
                )
              }
              onChange={(event) =>
                updateFilters({
                  category:
                    decodeCategoryFilter(
                      event.target.value,
                    ),
                })
              }
              disabled={disabled}
            >

              <option value="all">
                Todas las categorías
              </option>

              {availableCategories.map(
                (category) => (
                  <option
                    key={category.id}
                    value={`category:${category.id}`}
                  >
                    {category.name}
                  </option>
                ),
              )}

              {hasUnassignedCategories && (
                <option value="unassigned">
                  Sin categoría
                </option>
              )}

            </select>

          </div>

        </div>

        {/* ACTIVE CATEGORY CHIP */}

        {filters.category.kind !== 'all' && (
          <div className="inventory-filters__chips">

            <button
              type="button"
              className="inventory-filters__chip"
              disabled={disabled}
              aria-label="Quitar filtro de categoría"
              onClick={() =>
                updateFilters({
                  category: {
                    kind: 'all',
                  },
                })
              }
            >

              <Tag
                size={14}
                aria-hidden="true"
              />

              <span>
                {filters.category.kind ===
                'unassigned'
                  ? 'Sin categoría'
                  : categoryNames.get(
                      filters.category.categoryId,
                    ) ??
                    'Categoría no disponible'}
              </span>

              <X
                size={15}
                aria-hidden="true"
              />

            </button>

          </div>
        )}

        {/* RESULTS INFORMATION */}

        <footer className="inventory-filters__footer">

          <p
            role="status"
            aria-atomic="true"
          >
            Mostrando{' '}

            <strong>
              {visibleCount}
            </strong>

            {' '}de {items.length}
            {' '}productos del hogar.
          </p>

          {filters.location !== 'all' && (
            <span className="inventory-filters__scope">
              Contadores de la ubicación seleccionada
            </span>
          )}

        </footer>

      </Card>
    </section>
  )
}
