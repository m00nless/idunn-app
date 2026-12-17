
import { useState } from 'react'

import {
  ArrowDownUp,
  History,
  PackagePlus,
  RefreshCw,
  Settings2,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Button } from '../../../shared/components/Button'
import { Dialog } from '../../../shared/components/Dialog'

import {
  ResetDemoDialog,
} from '../../../shared/components/ResetDemoDialog'

import { InventorySummary } from '../components/InventorySummary'
import { LocationSelector } from '../components/LocationSelector'
import { InventoryFilters } from '../components/InventoryFilters'
import { InventoryList } from '../components/InventoryList'
import { StockMovementForm } from '../components/StockMovementForm'
import { EditInventoryProduct } from '../components/EditInventoryProduct'
import { AddInventoryProduct } from '../components/AddInventoryProduct'
import { StockHistory } from '../components/StockHistory'

import { useInventory } from '../hooks/useInventory'

import './InventoryPage.css'

/* =========================================
   INVENTORY PAGE
   FOREST PREMIUM
   SHARED HOME STATE
   ========================================= */

export function InventoryPage() {
  const {
    demoHomeId,
    items,
    movements,
    error,
    dialog,
    demoVersion,
    filters,
    selectedItem,
    counts,
    visibleItems,
    locationItems,
    hasActiveFilters,
    categories,
    catalog,
    setFilters,
    handleLocationChange,
    clearFilters,
    openAddDialog,
    openMovementDialog,
    openEditDialog,
    openHistoryDialog,
    closeDialog,
    handleAddProduct,
    handleEditProduct,
    handleAdjustStock,
    handleStockMovementSubmit,
    resetDemo,
  } = useInventory()

  /* =========================================
     RESET CONFIRMATION
     ========================================= */

  const [
    resetDialogOpen,
    setResetDialogOpen,
  ] = useState(false)

  const [
    resetDialogDemoVersion,
    setResetDialogDemoVersion,
  ] = useState(demoVersion)

  if (
    resetDialogDemoVersion !== demoVersion
  ) {
    setResetDialogDemoVersion(demoVersion)

    setResetDialogOpen(false)
  }

  function openResetDialog() {
    if (dialog !== null) {
      return
    }

    setResetDialogOpen(true)
  }

  function closeResetDialog() {
    setResetDialogOpen(false)
  }

  function handleConfirmReset() {
    if (
      !resetDialogOpen ||
      resetDialogDemoVersion !== demoVersion
    ) {
      return
    }

    resetDemo()

    setResetDialogOpen(false)
  }

  /* =========================================
     DIALOG ERROR
     ========================================= */

  const dialogError = error ? (
    <Card
      variant="outline"
      padding="sm"
      className="inventory-page__feedback"
    >
      <p role="alert">{error}</p>
    </Card>
  ) : null

  /* =========================================
     PAGE CONTENT
     ========================================= */

  return (
    <section className="inventory-page">

      {/* PAGE HEADER */}

      <PageHeader
        eyebrow="Cuida lo que tienes"
        title="Mi despensa"
        description="Todo en su lugar, todo en equilibrio."
        actions={
          <Button
            type="button"
            variant="primary"
            leftIcon={<PackagePlus size={20} />}
            onClick={openAddDialog}
          >
            Añadir producto
          </Button>
        }
      />

      {/* INVENTORY SUMMARY */}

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

      {/* INVENTORY FILTERS */}

      <InventoryFilters
        items={items}
        categories={categories}
        filters={filters}
        onChange={setFilters}
      />

      {/* PAGE ERROR */}

      {error && !dialog && (
        <Card
          variant="outline"
          padding="md"
          className="inventory-page__feedback"
        >
          <p role="alert">{error}</p>
        </Card>
      )}

      {/* INVENTORY LIST */}

      <InventoryList
        key={demoVersion}
        items={visibleItems}
        totalCount={items.length}
        locationCount={locationItems.length}
        hasLocationFilter={filters.location !== 'all'}
        hasActiveFilters={hasActiveFilters}
        onAddProduct={openAddDialog}
        onClearFilters={clearFilters}
        onAdjustStock={handleAdjustStock}
        onStockMovement={openMovementDialog}
        onEdit={openEditDialog}
        onHistory={openHistoryDialog}
      />

      {/* DEMONSTRATION FOOTER */}

      <footer className="inventory-page__footer">
        <p>
          Inventario del hogar · Modo demostración
        </p>

        <Button
          type="button"
          variant="secondary"
          leftIcon={<RefreshCw size={17} />}
          onClick={openResetDialog}
          disabled={dialog !== null}
        >
          Restablecer demostración
        </Button>
      </footer>

      {/* ADD PRODUCT DIALOG */}

      {dialog?.kind === 'add' && (
        <Dialog
          open
          title="Añadir a mi despensa"
          description="Organiza lo que tienes en casa."
          icon={<PackagePlus strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <AddInventoryProduct
            products={catalog}
            items={items}
            homeId={demoHomeId}
            onSubmit={handleAddProduct}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* STOCK MOVEMENT DIALOG */}

      {dialog?.kind === 'movement' && selectedItem && (
        <Dialog
          open
          title="Registrar movimiento"
          description="Actualiza las existencias de tu despensa."
          icon={<ArrowDownUp strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <StockMovementForm
            key={selectedItem.id}
            item={selectedItem}
            onSubmit={handleStockMovementSubmit}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* EDIT PRODUCT DIALOG */}

      {dialog?.kind === 'edit' && selectedItem && (
        <Dialog
          open
          title="Configurar producto"
          description="Adapta las existencias a tu hogar."
          icon={<Settings2 strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          {dialogError}

          <EditInventoryProduct
            key={selectedItem.id}
            item={selectedItem}
            onSubmit={handleEditProduct}
            onCancel={closeDialog}
          />
        </Dialog>
      )}

      {/* STOCK HISTORY DIALOG */}

      {dialog?.kind === 'history' && selectedItem && (
        <Dialog
          open
          title="Historial de movimientos"
          description="Consulta las entradas y salidas de este producto."
          icon={<History strokeWidth={1.8} />}
          size="md"
          onClose={closeDialog}
        >
          <StockHistory
            key={selectedItem.id}
            item={selectedItem}
            movements={movements}
            onClose={closeDialog}
          />
        </Dialog>
      )}

      {/* RESET DEMONSTRATION DIALOG */}

      {resetDialogOpen && dialog === null && (
        <ResetDemoDialog
          open
          onConfirm={handleConfirmReset}
          onClose={closeResetDialog}
        />
      )}

    </section>
  )
}
