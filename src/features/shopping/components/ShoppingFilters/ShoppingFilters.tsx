
import {
  useId,
  useState,
} from 'react'

import {
  CheckCircle,
  Clock,
  LayoutList,
  ListFilter,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Input } from '../../../../shared/components/Input'

import type {
  ShoppingCounts,
  ShoppingFilterValues,
  ShoppingStatusFilter,
} from '../../types/shopping.types'

import {
  DEFAULT_SHOPPING_FILTERS,
  getActiveFilterCount,
} from '../../utils/shopping.utils'

import './ShoppingFilters.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface ShoppingFiltersProps {
  filters: ShoppingFilterValues
  counts: ShoppingCounts
  categories: readonly string[]
  visibleCount: number

  onChange: (
    filters: ShoppingFilterValues,
  ) => void

  className?: string
}

/* ========================================
   SHOPPING FILTERS
   ======================================== */

export function ShoppingFilters({
  filters,
  counts,
  categories,
  visibleCount,
  onChange,
  className = '',
}: ShoppingFiltersProps) {
  const generatedId = useId()

  const categoryId =
    `${generatedId}-category`

  const categoryPanelId =
    `${generatedId}-category-panel`

  const [categoriesExpanded, setCategoriesExpanded] =
    useState(false)

  const activeCount =
    getActiveFilterCount(filters)

  const statusOptions = [
    {
      value: 'all',
      label: 'Todos',
      count: counts.total,
      icon: LayoutList,
    },
    {
      value: 'pending',
      label: 'Pendientes',
      count: counts.pending,
      icon: Clock,
    },
    {
      value: 'completed',
      label: 'Comprados',
      count: counts.completed,
      icon: CheckCircle,
    },
  ] satisfies {
    value: ShoppingStatusFilter
    label: string
    count: number
    icon: typeof LayoutList
  }[]

  const availableCategories =
    filters.category &&
    !categories.includes(filters.category)
      ? [...categories, filters.category]
      : categories

  const classes = [
    'shopping-filters',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     FILTER HANDLERS
     ======================================== */

  function updateQuery(query: string) {
    onChange({
      ...filters,
      query,
    })
  }

  function updateStatus(
    status: ShoppingStatusFilter,
  ) {
    onChange({
      ...filters,
      status,
    })
  }

  function updateCategory(category: string) {
    onChange({
      ...filters,
      category,
    })
  }

  function clearFilters() {
    onChange({
      ...DEFAULT_SHOPPING_FILTERS,
    })

    setCategoriesExpanded(false)
  }

  return (
    <section
      className={classes}
      aria-label="Búsqueda y filtros de compra"
    >
      <Card
        padding="md"
        className="shopping-filters__card"
      >

        {/* FILTER HEADER */}

        <header className="shopping-filters__header">

          <div className="shopping-filters__heading">
            <SlidersHorizontal
              size={20}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <h2>Explorar artículos</h2>
          </div>

          {activeCount > 0 && (
            <button
              type="button"
              className="shopping-filters__clear"
              onClick={clearFilters}
            >
              Limpiar filtros ({activeCount})
            </button>
          )}

        </header>

        {/* SEARCH FIELD */}

        <div className="shopping-filters__search">

          <div className="shopping-filters__search-field">
            <Input
              type="search"
              aria-label="Buscar artículos"
              placeholder="Buscar artículos..."
              leftIcon={<Search size={20} />}
              value={filters.query}
              onChange={(event) =>
                updateQuery(event.target.value)
              }
              fullWidth
            />

            {filters.query && (
              <button
                type="button"
                className="shopping-filters__search-clear"
                aria-label="Limpiar búsqueda"
                onClick={() => updateQuery('')}
              >
                <X
                  size={18}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          <button
            type="button"
            className={[
              'shopping-filters__category-toggle',
              (
                categoriesExpanded ||
                Boolean(filters.category)
              ) &&
                'shopping-filters__category-toggle--active',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label="Filtrar por categoría"
            aria-expanded={categoriesExpanded}
            aria-controls={categoryPanelId}
            onClick={() =>
              setCategoriesExpanded(
                (current) => !current,
              )
            }
          >
            <ListFilter
              size={22}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Filtros</span>

            {filters.category && (
              <span
                className="shopping-filters__active-dot"
                aria-hidden="true"
              />
            )}

          </button>

        </div>

        {/* STATUS FILTERS */}

        <div
          className="shopping-filters__statuses"
          role="group"
          aria-label="Estado de los artículos"
        >
          {statusOptions.map((option) => {
            const StatusIcon = option.icon

            const isActive =
              filters.status === option.value

            return (
              <button
                key={option.value}
                type="button"
                className={[
                  'shopping-filters__status',
                  isActive &&
                    'shopping-filters__status--active',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={isActive}
                onClick={() =>
                  updateStatus(option.value)
                }
              >
                <span className="shopping-filters__status-label">

                  <StatusIcon
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  {option.label}

                </span>

                <span className="shopping-filters__status-count">
                  {option.count}
                </span>
              </button>
            )
          })}
        </div>

        {/* CATEGORY PANEL */}

        <div
          id={categoryPanelId}
          className="shopping-filters__category-panel"
          hidden={!categoriesExpanded}
        >

          <label
            htmlFor={categoryId}
            className="shopping-filters__category-label"
          >
            Categoría
          </label>

          <select
            id={categoryId}
            className="shopping-filters__select"
            value={filters.category}
            onChange={(event) =>
              updateCategory(event.target.value)
            }
          >
            <option value="">
              Todas las categorías
            </option>

            {availableCategories.map((category) => (
              <option
                key={category}
                value={category}
              >
                {category}
              </option>
            ))}

          </select>

        </div>

        {/* ACTIVE CATEGORY */}

        {filters.category && (
          <div className="shopping-filters__active">

            <button
              type="button"
              className="shopping-filters__chip"
              aria-label={`Quitar filtro de ${filters.category}`}
              onClick={() => updateCategory('')}
            >
              <Tag
                size={15}
                aria-hidden="true"
              />

              <span>{filters.category}</span>

              <X
                size={15}
                aria-hidden="true"
              />
            </button>

          </div>
        )}

      </Card>

      {/* RESULTS COUNT */}

      <p
        className="shopping-filters__results"
        role="status"
        aria-atomic="true"
      >
        Mostrando{' '}

        <strong>{visibleCount}</strong>

        {' '}de {counts.total}{' '}

        {counts.total === 1
          ? 'artículo'
          : 'artículos'}
      </p>

    </section>
  )
}
