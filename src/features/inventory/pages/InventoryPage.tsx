
import { useState } from 'react'

import { PageHeader } from '../../../shared/components/PageHeader'

import { InventorySummary } from '../components/InventorySummary'
import { LocationSelector } from '../components/LocationSelector'

import type {
  InventoryFilterValues,
  InventoryLocationFilter,
} from '../types/inventory.types'

import {
  DEFAULT_INVENTORY_FILTERS,
} from '../constants/inventory.constants'

import { inventoryMock } from '../mocks/inventory.mock'

import {
  filterInventoryItems,
  getInventoryCounts,
} from '../utils/inventory.utils'

import './InventoryPage.css'

/* ========================================
   INVENTORY PAGE
   FOREST PREMIUM
   ======================================== */

export function InventoryPage() {
  /* ========================================
     INVENTORY DEMO DATA
     ======================================== */

  const items = inventoryMock

  /* ========================================
     INVENTORY FILTERS

     Temporary local state until useInventory.
     ======================================== */

  const [filters, setFilters] =
    useState<InventoryFilterValues>({
      ...DEFAULT_INVENTORY_FILTERS,
    })

  /* ========================================
     INVENTORY COUNTS
     ======================================== */

  const counts =
    getInventoryCounts(items)

  /* ========================================
     FILTERED INVENTORY
     ======================================== */

  const visibleItems =
    filterInventoryItems(
      items,
      filters,
    )

  /* ========================================
     LOCATION CHANGE
     ======================================== */

  function handleLocationChange(
    location: InventoryLocationFilter,
  ) {
    setFilters((currentFilters) => ({
      ...currentFilters,
      location,
    }))
  }

  /* ========================================
     PAGE CONTENT
     ======================================== */

  return (
    <section className="inventory-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Cuida lo que tienes"
        title="Mi despensa"
        description="Todo en su lugar, todo en equilibrio."
      />

      {/* GLOBAL INVENTORY SUMMARY */}

      <InventorySummary
        counts={counts}
        homeName="Mi hogar"
      />

      {/* LOCATION SELECTOR */}

      <LocationSelector
        items={items}
        value={filters.location}
        onChange={handleLocationChange}
      />

      {/* TEMPORARY FILTER RESULTS */}

      <section
        className="inventory-page__results"
        aria-label="Productos de la ubicación seleccionada"
      >
        <h2>Mis productos</h2>

        <p
          className="inventory-page__results-count"
          role="status"
          aria-atomic="true"
        >
          {visibleItems.length} de {items.length}
          {' '}productos
        </p>

      </section>

    </section>
  )
}
