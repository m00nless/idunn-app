
import { useId, useState } from 'react'
import type { FormEvent } from 'react'

import {
  CircleAlert,
  CircleCheck,
  LibraryBig,
  Package,
  PackagePlus,
  PackageX,
  Search,
  TriangleAlert,
} from 'lucide-react'

import { Input } from '../../../../shared/components/Input'
import { Button } from '../../../../shared/components/Button'
import { Badge } from '../../../../shared/components/Badge'

import {
  StorageLocationPicker,
} from '../StorageLocationPicker'

import {
  formatProductQuantity,
  getProductUnitLabel,
} from '../../../../shared/constants/product.constants'

import type {
  InventoryItemData,
  NewInventoryProduct,
} from '../../types/inventory.types'

import {
  DEFAULT_INVENTORY_STOCK,
  DEFAULT_INVENTORY_MIN_STOCK,
} from '../../constants/inventory.constants'

import {
  isValidInventoryStock,
  findExistingInventoryProduct,
} from '../../utils/inventory.utils'

import type {
  InventoryCatalogEntry,
} from '../../mocks/inventoryCatalog.mock'

import './AddInventoryProduct.css'

/* TYPES */

export type AddInventoryProductValues =
  NewInventoryProduct

export interface AddInventoryProductProps {
  products: readonly InventoryCatalogEntry[]
  items: readonly InventoryItemData[]
  homeId: string
  onSubmit: (values: AddInventoryProductValues) => void
  onCancel: () => void
  disabled?: boolean
  className?: string
}

/* SEARCH NORMALIZATION */

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim()
}

/* QUANTITY PARSER */

export function parseInventoryQuantity(
  value: string,
): number | null {
  const normalized = value.trim()

  if (!/^\d+$/.test(normalized)) {
    return null
  }

  const quantity = Number(normalized)

  return isValidInventoryStock(quantity)
    ? quantity
    : null
}

/* CATALOG ACCESS */

export function isAvailableCatalogProduct(
  entry: InventoryCatalogEntry,
  homeId: string,
): boolean {
  const { product } = entry

  return (
    product.archivedAt === null &&
    (
      product.homeId === null ||
      product.homeId === homeId
    )
  )
}

/* ADD INVENTORY PRODUCT */

export function AddInventoryProduct({
  products,
  items,
  homeId,
  onSubmit,
  onCancel,
  disabled = false,
  className = '',
}: AddInventoryProductProps) {
  const generatedId = useId()

  const searchId = `${generatedId}-search`
  const stockId = `${generatedId}-stock`
  const minimumId = `${generatedId}-minimum`

  const [query, setQuery] = useState('')

  const [selectedProductId, setSelectedProductId] =
    useState<string | null>(null)

  const [stock, setStock] = useState(
    String(DEFAULT_INVENTORY_STOCK),
  )

  const [minStock, setMinStock] = useState(
    String(DEFAULT_INVENTORY_MIN_STOCK),
  )

  const [location, setLocation] =
    useState<InventoryItemData['location']>(null)

  const [showAllResults, setShowAllResults] =
    useState(false)

  /* CATALOG SEARCH */

  const existingProductIds = new Set(
    items
      .filter((item) => item.homeId === homeId)
      .map((item) => item.productId),
  )

  const availableProducts = products.filter(
    (entry) =>
      isAvailableCatalogProduct(entry, homeId),
  )

  const normalizedQuery = normalizeSearch(query)

  const searchTerms = normalizedQuery
    .split(/\s+/)
    .filter(Boolean)

  const searchResults = availableProducts
    .filter((entry) => {
      const searchableText = normalizeSearch([
        entry.product.name,
        entry.categoryName ?? '',
        entry.product.barcode ?? '',
      ].join(' '))

      return searchTerms.every(
        (term) => searchableText.includes(term),
      )
    })
    .sort((a, b) => {
      const aExists = existingProductIds.has(
        a.product.id,
      )

      const bExists = existingProductIds.has(
        b.product.id,
      )

      if (aExists !== bExists) {
        return aExists ? 1 : -1
      }

      const aExact =
        normalizeSearch(a.product.name) ===
          normalizedQuery ||
        a.product.barcode === query.trim()

      const bExact =
        normalizeSearch(b.product.name) ===
          normalizedQuery ||
        b.product.barcode === query.trim()

      if (aExact !== bExact) {
        return aExact ? -1 : 1
      }

      return a.product.name.localeCompare(
        b.product.name,
        'es',
      )
    })

  const visibleResults = showAllResults
    ? searchResults
    : searchResults.slice(0, 6)

  /* SELECTED PRODUCT */

  const selectedProduct = availableProducts.find(
    (entry) =>
      entry.product.id === selectedProductId,
  )

  const alreadyExists =
    selectedProductId !== null &&
    Boolean(
      findExistingInventoryProduct(
        items,
        homeId,
        selectedProductId,
      ),
    )

  const selectionUnavailable =
    selectedProductId !== null &&
    !selectedProduct

  /* VALIDATION */

  const parsedStock = parseInventoryQuantity(stock)
  const parsedMinimum = parseInventoryQuantity(minStock)

  const stockValid = parsedStock !== null
  const minimumValid = parsedMinimum !== null

  const quantitiesValid =
    stockValid && minimumValid

  const isValid =
    !disabled &&
    Boolean(homeId) &&
    Boolean(selectedProduct) &&
    !alreadyExists &&
    quantitiesValid

  const isEmpty = parsedStock === 0

  const isLow =
    parsedStock !== null &&
    parsedMinimum !== null &&
    parsedStock < parsedMinimum

  const statusVariant =
    isEmpty
      ? 'danger'
      : isLow
        ? 'warning'
        : 'success'

  /* FORM HANDLERS */

  function handleSelectProduct(
    entry: InventoryCatalogEntry,
  ) {
    if (disabled) {
      return
    }

    setSelectedProductId(entry.product.id)

    setStock(String(DEFAULT_INVENTORY_STOCK))
    setMinStock(String(DEFAULT_INVENTORY_MIN_STOCK))
    setLocation(null)
  }

  function handleSearchChange(value: string) {
    setQuery(value)
    setShowAllResults(false)
    setSelectedProductId(null)
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (
      !isValid ||
      !selectedProduct ||
      parsedStock === null ||
      parsedMinimum === null
    ) {
      return
    }

    onSubmit({
      productId: selectedProduct.product.id,
      stock: parsedStock,
      minStock: parsedMinimum,
      location,
    })
  }

  const classes = [
    'add-inventory-product',
    className,
  ].filter(Boolean).join(' ')

  return (
    <form
      className={classes}
      onSubmit={handleSubmit}
      noValidate
    >

      {/* CATALOG SEARCH */}

      <section
        className="add-inventory-product__search"
        aria-label="Buscar en el catálogo"
      >
        <Input
          id={searchId}
          label="Buscar producto"
          type="search"
          placeholder="Nombre o código de barras..."
          value={query}
          onChange={(event) =>
            handleSearchChange(event.target.value)
          }
          leftIcon={<Search size={19} />}
          autoComplete="off"
          disabled={disabled}
          fullWidth
        />

        <div className="add-inventory-product__results-header">
          <span>Productos del catálogo</span>

          <span role="status">
            {searchResults.length} resultados
          </span>
        </div>

        {visibleResults.length > 0 ? (
          <ul className="add-inventory-product__results">

            {visibleResults.map((entry) => {
              const { product } = entry

              const selected =
                selectedProductId === product.id

              const exists =
                existingProductIds.has(product.id)

              return (
                <li key={product.id}>
                  <button
                    type="button"
                    className={[
                      'add-inventory-product__option',
                      selected &&
                        'add-inventory-product__option--selected',
                      exists &&
                        'add-inventory-product__option--existing',
                    ].filter(Boolean).join(' ')}
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() =>
                      handleSelectProduct(entry)
                    }
                  >
                    <span
                      className="add-inventory-product__option-icon"
                      aria-hidden="true"
                    >
                      <Package
                        size={22}
                        strokeWidth={1.8}
                      />
                    </span>

                    <span className="add-inventory-product__option-info">
                      <strong>{product.name}</strong>

                      <span>
                        {entry.categoryName ?? 'Sin categoría'}
                        {' · '}
                        {getProductUnitLabel(product.unit, 2)}
                      </span>

                      {product.barcode && (
                        <span>
                          Código: {product.barcode}
                        </span>
                      )}

                      {exists && (
                        <span className="add-inventory-product__existing-label">
                          <CircleCheck
                            size={14}
                            aria-hidden="true"
                          />

                          Ya está en tu despensa
                        </span>
                      )}
                    </span>

                    {selected && (
                      <CircleCheck
                        className="add-inventory-product__selected-icon"
                        size={21}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="add-inventory-product__empty">
            <Search size={28} aria-hidden="true" />

            <strong>No encontramos productos</strong>

            <p>
              Prueba con otro nombre, categoría
              o código de barras.
            </p>

            <p>
              Los productos nuevos se crearán
              desde el módulo de catálogo.
            </p>
          </div>
        )}

        {searchResults.length > 6 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() =>
              setShowAllResults((current) => !current)
            }
          >
            {showAllResults
              ? 'Mostrar menos'
              : `Ver los ${searchResults.length} resultados`}
          </Button>
        )}
      </section>

      {/* UNAVAILABLE SELECTION */}

      {selectionUnavailable && (
        <div
          className="add-inventory-product__notice add-inventory-product__notice--warning"
          role="alert"
        >
          <CircleAlert size={20} aria-hidden="true" />

          <p>
            El producto seleccionado ya no
            está disponible.
          </p>
        </div>
      )}

      {/* SELECTED PRODUCT */}

      {selectedProduct && (
        <>
          <section className="add-inventory-product__selected">
            <div className="add-inventory-product__selected-heading">
              <LibraryBig size={21} aria-hidden="true" />

              <div>
                <strong>
                  {selectedProduct.product.name}
                </strong>

                <span>Producto del catálogo</span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => setSelectedProductId(null)}
            >
              Cambiar
            </Button>
          </section>

          {alreadyExists ? (
            <div
              className="add-inventory-product__notice add-inventory-product__notice--warning"
              role="status"
            >
              <CircleAlert size={21} aria-hidden="true" />

              <div>
                <strong>Este producto ya existe</strong>

                <p>
                  Utiliza su tarjeta en la despensa
                  para registrar nuevas existencias.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* STOCK CONFIGURATION */}

              <fieldset className="add-inventory-product__fieldset">
                <legend>Configurar existencias</legend>

                <div className="add-inventory-product__stock-fields">
                  <Input
                    id={stockId}
                    label="Stock inicial"
                    type="text"
                    inputMode="numeric"
                    value={stock}
                    onChange={(event) =>
                      setStock(event.target.value)
                    }
                    helperText={
                      getProductUnitLabel(
                        selectedProduct.product.unit,
                        2,
                      )
                    }
                    error={
                      !stockValid
                        ? 'Introduce un entero válido.'
                        : undefined
                    }
                    disabled={disabled}
                    required
                    fullWidth
                  />

                  <Input
                    id={minimumId}
                    label="Stock mínimo"
                    type="text"
                    inputMode="numeric"
                    value={minStock}
                    onChange={(event) =>
                      setMinStock(event.target.value)
                    }
                    helperText={
                      getProductUnitLabel(
                        selectedProduct.product.unit,
                        2,
                      )
                    }
                    error={
                      !minimumValid
                        ? 'Introduce un entero válido.'
                        : undefined
                    }
                    disabled={disabled}
                    required
                    fullWidth
                  />
                </div>
              </fieldset>

              {/* SHARED STORAGE LOCATION PICKER */}

              <StorageLocationPicker
                value={location}
                onChange={setLocation}
                disabled={disabled}
              />

              {/* INITIAL STOCK PREVIEW */}

              {quantitiesValid && (
                <section
                  className="add-inventory-product__preview"
                  aria-label="Estado inicial del producto"
                  aria-live="polite"
                >
                  <h3>Estado inicial</h3>

                  <dl className="add-inventory-product__preview-values">
                    <div>
                      <dt>Stock inicial</dt>

                      <dd>
                        {formatProductQuantity(
                          parsedStock,
                          selectedProduct.product.unit,
                          true,
                        )}
                      </dd>
                    </div>

                    <div>
                      <dt>Stock mínimo</dt>

                      <dd>
                        {formatProductQuantity(
                          parsedMinimum,
                          selectedProduct.product.unit,
                          true,
                        )}
                      </dd>
                    </div>
                  </dl>

                  <Badge
                    variant={statusVariant}
                    icon={
                      isEmpty
                        ? <PackageX size={15} />
                        : isLow
                          ? <TriangleAlert size={15} />
                          : <CircleCheck size={15} />
                    }
                  >
                    {isEmpty
                      ? 'Agotado'
                      : isLow
                        ? 'Stock bajo'
                        : 'Stock suficiente'}
                  </Badge>

                  <p>
                    {parsedStock > 0
                      ? 'Se registrará un movimiento de stock inicial.'
                      : 'El producto se añadirá sin generar un movimiento de cantidad cero.'}
                  </p>
                </section>
              )}
            </>
          )}
        </>
      )}

      {/* FORM ACTIONS */}

      <footer className="add-inventory-product__actions">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={disabled}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          variant="primary"
          leftIcon={<PackagePlus size={19} />}
          disabled={!isValid}
        >
          Añadir a la despensa
        </Button>
      </footer>

    </form>
  )
}
