
import { PageHeader } from '../../../shared/components/PageHeader'

import { InventorySummary } from '../components/InventorySummary'

import { inventoryMock } from '../mocks/inventory.mock'

import {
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

  const counts =
    getInventoryCounts(inventoryMock)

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

      {/* INVENTORY SUMMARY */}

      <InventorySummary
        counts={counts}
        homeName="Mi hogar"
      />

    </section>
  )
}
