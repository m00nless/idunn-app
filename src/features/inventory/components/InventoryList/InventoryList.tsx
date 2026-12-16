
import { useId, useState } from 'react'

import {
  ArrowDownUp,
  LayoutGrid,
  List,
  PackageOpen,
  PackagePlus,
  SearchX,
} from 'lucide-react'

import { Button } from '../../../../shared/components/Button'
import { Card } from '../../../../shared/components/Card'

import { InventoryItem } from '../InventoryItem'

import type {
  InventoryItemData,
  InventoryViewMode,
  StockAdjustment,
} from '../../types/inventory.types'

import {
  sortInventoryItems,
} from '../../utils/inventorySort.utils'

import type {
  InventorySortMode,
} from '../../utils/inventorySort.utils'

import './InventoryList.css'

/* TYPES */

export interface InventoryListProps {
  items: readonly InventoryItemData[]
  totalCount: number
  locationCount: number
  hasLocationFilter: boolean
  hasActiveFilters: boolean
  onAddProduct: () => void
  onClearFilters: () => void
  onAdjustStock: (adjustment: StockAdjustment) => void
  onStockMovement: (item: InventoryItemData) => void
  onEdit: (item: InventoryItemData) => void
  onHistory?: (item: InventoryItemData) => void
  className?: string
}

/* SORT OPTIONS */

const sortOptions: readonly {
  value: InventorySortMode
  label: string
}[] = [
  {
    value: 'priority',
    label: 'Prioridad de reposición',
  },
  {
    value: 'name',
    label: 'Nombre A–Z',
  },
  {
    value: 'name-desc',
    label: 'Nombre Z–A',
  },
  {
    value: 'stock',
    label: 'Menor stock',
  },
  {
    value: 'stock-desc',
    label: 'Mayor stock',
  },
  {
    value: 'updated',
    label: 'Actualizados recientemente',
  },
]

/* INVENTORY LIST */

export function InventoryList({
  items,
  totalCount,
  locationCount,
  hasLocationFilter,
  hasActiveFilters,
  onAddProduct,
  onClearFilters,
  onAdjustStock,
  onStockMovement,
  onEdit,
  onHistory,
  className = '',
}: InventoryListProps) {
  const generatedId = useId()

  const titleId = `${generatedId}-title`
  const sortId = `${generatedId}-sort`

  /* PRESENTATION STATE */

  const [viewMode, setViewMode] =
    useState<InventoryViewMode>('grid')

  const [sortMode, setSortMode] =
    useState<InventorySortMode>('priority')

  /* SORTED PRODUCTS */

  const sortedItems = sortInventoryItems(
    items,
    sortMode,
  )

  /* EMPTY STATES */

  const isInventoryEmpty = totalCount === 0

  const isLocationEmpty =
    !isInventoryEmpty &&
    hasLocationFilter &&
    locationCount === 0

  const hasResults = sortedItems.length > 0

  const EmptyIcon =
    isInventoryEmpty || isLocationEmpty
      ? PackageOpen
      : SearchX

  const emptyTitle =
    isInventoryEmpty
      ? 'Tu despensa está vacía'
      : isLocationEmpty
        ? 'Este espacio está vacío'
        : 'No encontramos productos'

  const emptyDescription =
    isInventoryEmpty
      ? 'Añade tus primeros productos y empieza a organizar tu hogar.'
      : isLocationEmpty
        ? 'Todavía no tienes productos en esta ubicación.'
        : 'Prueba con otros filtros o términos de búsqueda.'

  const classes = [
    'inventory-list',
    className,
  ].filter(Boolean).join(' ')

  return (
    <section
      className={classes}
      aria-labelledby={titleId}
    >

      {/* LIST HEADER */}

      <header className="inventory-list__header">

        <div className="inventory-list__heading">
          <h2 id={titleId}>Mis productos</h2>

          <p
            className="inventory-list__count"
            role="status"
          >
            {items.length}
            {' de '}
            {totalCount}
            {' productos'}
          </p>
        </div>

        {/* VIEW SELECTOR */}

        <div
          className="inventory-list__view-selector"
          role="group"
          aria-label="Modo de visualización"
        >
          <button
            type="button"
            className={[
              'inventory-list__view-button',
              viewMode === 'grid' &&
                'inventory-list__view-button--active',
            ].filter(Boolean).join(' ')}
            aria-label="Vista cuadrícula"
            aria-pressed={viewMode === 'grid'}
            title="Vista cuadrícula"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid
              size={20}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className={[
              'inventory-list__view-button',
              viewMode === 'list' &&
                'inventory-list__view-button--active',
            ].filter(Boolean).join(' ')}
            aria-label="Vista lista"
            aria-pressed={viewMode === 'list'}
            title="Vista lista"
            onClick={() => setViewMode('list')}
          >
            <List
              size={22}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
        </div>

      </header>

      {/* SORT TOOLBAR */}

      <div className="inventory-list__toolbar">
        <div className="inventory-list__sort">

          <label htmlFor={sortId}>
            <ArrowDownUp
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>Ordenar por</span>
          </label>

          <select
            id={sortId}
            value={sortMode}
            disabled={!hasResults}
            onChange={(event) => {
              const selected = sortOptions.find(
                (option) =>
                  option.value === event.target.value,
              )

              if (selected) {
                setSortMode(selected.value)
              }
            }}
          >
            {sortOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* PRODUCTS */}

      {hasResults ? (
        <ul
          className={[
            'inventory-list__products',
            `inventory-list__products--${viewMode}`,
          ].join(' ')}
          aria-label="Productos de la despensa"
        >
          {sortedItems.map((item) => (
            <li
              key={item.id}
              className="inventory-list__product"
            >
              <InventoryItem
                item={item}
                onAdjustStock={onAdjustStock}
                onStockMovement={onStockMovement}
                onEdit={onEdit}
                {...(onHistory ? { onHistory } : {})}
              />
            </li>
          ))}
        </ul>
      ) : (
        <Card
          padding="lg"
          className="inventory-list__empty"
        >
          <div
            className="inventory-list__empty-icon"
            aria-hidden="true"
          >
            <EmptyIcon
              size={32}
              strokeWidth={1.7}
            />
          </div>

          <div className="inventory-list__empty-content">
            <h3>{emptyTitle}</h3>
            <p>{emptyDescription}</p>
          </div>

          <div className="inventory-list__empty-actions">
            {(isInventoryEmpty || isLocationEmpty) && (
              <Button
                type="button"
                variant="primary"
                leftIcon={<PackagePlus size={18} />}
                onClick={onAddProduct}
              >
                Añadir producto
              </Button>
            )}

            {!isInventoryEmpty && hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={onClearFilters}
              >
                {isLocationEmpty
                  ? 'Ver todos los productos'
                  : 'Limpiar filtros'}
              </Button>
            )}
          </div>
        </Card>
      )}

    </section>
  )
}
