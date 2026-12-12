
import {
  useId,
  useRef,
  useState,
} from 'react'

import type {
  FormEvent,
  KeyboardEvent,
} from 'react'

import {
  Apple,
  Carrot,
  Check,
  CircleCheck,
  Egg,
  House,
  Info,
  LibraryBig,
  Milk,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBasket,
  Sandwich,
  Wheat,
  X,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Input } from '../../../../shared/components/Input'
import { Button } from '../../../../shared/components/Button'
import { Badge } from '../../../../shared/components/Badge'

import type {
  ShoppingCatalogProduct,
  ShoppingCategoryIcon,
  ShoppingItemData,
  NewShoppingItem,
  AddShoppingItemResult,
} from '../../types/shopping.types'

import {
  findShoppingDuplicate,
  getRecommendedQuantity,
  isValidShoppingQuantity,
  needsRestock,
  searchShoppingCatalog,
} from '../../utils/shopping.utils'

import './AddShoppingItem.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface AddShoppingItemProps {
  products: readonly ShoppingCatalogProduct[]

  items: readonly ShoppingItemData[]

  onAdd: (
    item: NewShoppingItem,
    mergeId?: string,
  ) => AddShoppingItemResult

  className?: string
}

/* ========================================
   PRODUCT ICONS
   ======================================== */

const productIcons = {
  milk: Milk,
  egg: Egg,
  apple: Apple,
  carrot: Carrot,
  wheat: Wheat,
  bread: Sandwich,
  package: Package,
} satisfies Record<
  ShoppingCategoryIcon,
  typeof Package
>

/* ========================================
   CUSTOM PRODUCT OPTIONS
   ======================================== */

const customUnits = [
  'unidades',
  'litros',
  'mililitros',
  'kilogramos',
  'gramos',
  'paquetes',
]

const customCategories: {
  name: string
  icon: ShoppingCategoryIcon
}[] = [
  { name: 'Otros', icon: 'package' },
  { name: 'Lácteos', icon: 'milk' },
  { name: 'Huevos', icon: 'egg' },
  { name: 'Fruta', icon: 'apple' },
  { name: 'Verduras', icon: 'carrot' },
  { name: 'Despensa', icon: 'wheat' },
  { name: 'Panadería', icon: 'bread' },
  { name: 'Bebidas', icon: 'package' },
]

type SelectedProduct =
  | {
      kind: 'linked'
      product: ShoppingCatalogProduct
    }
  | {
      kind: 'custom'
      name: string
    }

/* ========================================
   ADD SHOPPING ITEM
   ======================================== */

export function AddShoppingItem({
  products,
  items,
  onAdd,
  className = '',
}: AddShoppingItemProps) {
  const generatedId = useId()

  const resultsId = `${generatedId}-results`
  const unitId = `${generatedId}-unit`
  const categoryId = `${generatedId}-category`

  const searchRef =
    useRef<HTMLInputElement>(null)

  const quantityRef =
    useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')

  const [selected, setSelected] =
    useState<SelectedProduct | null>(null)

  const [quantity, setQuantity] =
    useState('1')

  const [customUnit, setCustomUnit] =
    useState('unidades')

  const [customCategory, setCustomCategory] =
    useState('Otros')

  const [activeIndex, setActiveIndex] =
    useState(-1)

  const [resultsOpen, setResultsOpen] =
    useState(false)

  const [confirmMergeId, setConfirmMergeId] =
    useState<string | undefined>()

  const [message, setMessage] =
    useState('')

  const [error, setError] =
    useState('')

  /* ========================================
     DERIVED SEARCH DATA
     ======================================== */

  const matches = searchShoppingCatalog(
    products,
    query,
    8,
  )

  const inventoryMatches = matches.filter(
    (product) => Boolean(product.inventory),
  )

  const catalogMatches = matches.filter(
    (product) => !product.inventory,
  )

  const orderedMatches = [
    ...inventoryMatches,
    ...catalogMatches,
  ]

  const showResults =
    resultsOpen &&
    !selected &&
    query.trim().length > 0

  const resultCount =
    orderedMatches.length + 1

  /* ========================================
     DERIVED SELECTION DATA
     ======================================== */

  const quantityNumber = Number(quantity)

  const validQuantity =
    quantity.trim() !== '' &&
    isValidShoppingQuantity(quantityNumber)

  const quantityError = validQuantity
    ? undefined
    : 'Introduce una cantidad entera superior a cero.'

  const selectedProduct =
    selected?.kind === 'linked'
      ? selected.product
      : undefined

  const selectedName =
    selected?.kind === 'custom'
      ? selected.name
      : selectedProduct?.name ?? ''

  const selectedUnit =
    selectedProduct?.unit ?? customUnit

  const selectedCategory =
    selectedProduct?.category ?? customCategory

  const selectedIcon =
    selectedProduct?.icon ??
    customCategories.find(
      (category) =>
        category.name === customCategory,
    )?.icon ??
    'package'

  const SelectedIcon =
    productIcons[selectedIcon]

  /* ========================================
     CREATE ITEM DRAFT
     ======================================== */

  const candidate: NewShoppingItem | null =
    selected && validQuantity
      ? {
          name: selectedName,
          quantity: quantityNumber,
          unit: selectedUnit,
          category: selectedCategory,
          icon: selectedIcon,

          ...(selectedProduct
            ? {
                productId: selectedProduct.id,
              }
            : {}),

          ...(selectedProduct?.inventory
            ? {
                homeProductId:
                  selectedProduct.inventory.id,
              }
            : {}),
        }
      : null

  const duplicate = candidate
    ? findShoppingDuplicate(items, candidate)
    : undefined

  const mergedQuantity = duplicate
    ? duplicate.quantity + quantityNumber
    : quantityNumber

  const mergeQuantityValid =
    isValidShoppingQuantity(mergedQuantity)

  const classes = [
    'add-shopping-item',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     SEARCH HANDLERS
     ======================================== */

  function updateQuery(value: string) {
    setQuery(value)
    setSelected(null)
    setActiveIndex(-1)
    setConfirmMergeId(undefined)
    setResultsOpen(true)
    setError('')
    setMessage('')
  }

  function clearSearch() {
    updateQuery('')
    setQuantity('1')
    setResultsOpen(false)

    searchRef.current?.focus()
  }

  /* ========================================
     SELECT EXISTING PRODUCT
     ======================================== */

  function selectProduct(
    product: ShoppingCatalogProduct,
  ) {
    setSelected({
      kind: 'linked',
      product,
    })

    setQuery(product.name)

    setQuantity(
      String(getRecommendedQuantity(product)),
    )

    setActiveIndex(-1)
    setConfirmMergeId(undefined)
    setResultsOpen(false)
    setError('')
    setMessage('')
  }

  /* ========================================
     SELECT FREE TEXT PRODUCT
     ======================================== */

  function selectCustomProduct() {
    const name = query.trim()

    if (!name) return

    setSelected({
      kind: 'custom',
      name,
    })

    setQuery(name)
    setQuantity('1')
    setCustomUnit('unidades')
    setCustomCategory('Otros')
    setActiveIndex(-1)
    setConfirmMergeId(undefined)
    setResultsOpen(false)
    setError('')
    setMessage('')
  }

  /* ========================================
     KEYBOARD NAVIGATION
     ======================================== */

  function handleSearchKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === 'Escape') {
      setResultsOpen(false)
      setActiveIndex(-1)
      return
    }

    if (
      selected ||
      !query.trim()
    ) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()

      setResultsOpen(true)

      setActiveIndex((current) =>
        (current + 1) % resultCount,
      )
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()

      setResultsOpen(true)

      setActiveIndex((current) =>
        current <= 0
          ? resultCount - 1
          : current - 1,
      )
    }

    if (event.key === 'Enter') {
      event.preventDefault()

      if (!showResults) {
        setResultsOpen(true)
        return
      }

      if (
        activeIndex >= 0 &&
        activeIndex < orderedMatches.length
      ) {
        const product =
          orderedMatches[activeIndex]

        if (product) {
          selectProduct(product)
        }

        return
      }

      if (
        activeIndex === orderedMatches.length
      ) {
        selectCustomProduct()
        return
      }

      if (orderedMatches.length === 1) {
        const product = orderedMatches[0]

        if (product) {
          selectProduct(product)
        }

        return
      }

      if (orderedMatches.length === 0) {
        selectCustomProduct()
        return
      }

      setActiveIndex(0)
    }
  }

  /* ========================================
     QUANTITY HANDLERS
     ======================================== */

  function updateQuantity(value: string) {
    setQuantity(value)
    setConfirmMergeId(undefined)
    setError('')
  }

  function changeQuantity(delta: number) {
    const next = quantityNumber + delta

    if (
      !validQuantity ||
      !isValidShoppingQuantity(next)
    ) {
      return
    }

    updateQuantity(String(next))
  }

  /* ========================================
     RESET FORM
     ======================================== */

  function resetForm() {
    setSelected(null)
    setQuery('')
    setQuantity('1')
    setCustomUnit('unidades')
    setCustomCategory('Otros')
    setActiveIndex(-1)
    setConfirmMergeId(undefined)
    setResultsOpen(false)
    setError('')

    searchRef.current?.focus()
  }

  /* ========================================
     ADD OR MERGE ITEM
     ======================================== */

  function submitItem(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!candidate) return

    if (
      duplicate &&
      !mergeQuantityValid
    ) {
      setError(
        'La cantidad total supera el máximo permitido.',
      )
      return
    }

    if (
      duplicate &&
      confirmMergeId !== duplicate.id
    ) {
      setConfirmMergeId(duplicate.id)
      return
    }

    const result = onAdd(
      candidate,
      duplicate
        ? confirmMergeId
        : undefined,
    )

    if (result.status === 'duplicate') {
      setConfirmMergeId(result.item.id)
      return
    }

    if (result.status === 'error') {
      setError(result.message)
      return
    }

    setMessage(
      result.status === 'merged'
        ? `Cantidad de ${candidate.name} actualizada.`
        : `${candidate.name} añadido a la compra.`,
    )

    resetForm()
  }

  /* ========================================
     RENDER PRODUCT OPTION
     ======================================== */

  function renderProductOption(
    product: ShoppingCatalogProduct,
    index: number,
  ) {
    const ProductIcon =
      productIcons[product.icon]

    const alreadyPending = items.some(
      (item) =>
        !item.purchased &&
        item.productId === product.id,
    )

    return (
      <div
        key={product.id}
        id={`${resultsId}-${index}`}
        role="option"
        aria-selected={activeIndex === index}
        className={[
          'add-shopping-item__option',
          activeIndex === index &&
            'add-shopping-item__option--active',
        ]
          .filter(Boolean)
          .join(' ')}
        onMouseDown={(event) =>
          event.preventDefault()
        }
        onClick={() => selectProduct(product)}
      >
        <span
          className="add-shopping-item__product-icon"
          aria-hidden="true"
        >
          <ProductIcon strokeWidth={1.8} />
        </span>

        <span className="add-shopping-item__product-info">
          <span className="add-shopping-item__product-name">
            {product.name}
          </span>

          <span className="add-shopping-item__product-meta">
            {product.category} · {product.unit}
          </span>

          {product.inventory && (
            <span className="add-shopping-item__product-meta">
              Stock: {product.inventory.currentStock}
              {' · '}
              Mínimo: {product.inventory.minimumStock}
            </span>
          )}

          {needsRestock(product) && (
            <span className="add-shopping-item__restock">
              Necesita reposición
            </span>
          )}
        </span>

        <span className="add-shopping-item__option-end">
          {alreadyPending && (
            <Badge variant="neutral" size="sm">
              En lista
            </Badge>
          )}

          <Plus
            size={20}
            aria-hidden="true"
          />
        </span>
      </div>
    )
  }

  /* ========================================
     COMPONENT CONTENT
     ======================================== */

  return (
    <section
      className={classes}
      aria-label="Añadir artículos a la compra"
    >
      <Card
        padding="md"
        className="add-shopping-item__card"
      >
        {/* HEADER */}

        <header className="add-shopping-item__header">
          <div
            className="add-shopping-item__brand"
            aria-hidden="true"
          >
            <ShoppingBasket
              size={28}
              strokeWidth={1.8}
            />
          </div>

          <div className="add-shopping-item__heading">
            <h2>Añadir a mi compra</h2>

            <p>
              Encuentra lo que necesita tu hogar.
            </p>
          </div>
        </header>

        <form
          className="add-shopping-item__form"
          onSubmit={submitItem}
        >
          {/* PRODUCT SEARCH */}

          <div className="add-shopping-item__search">
            <Input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-label="Buscar o añadir un producto"
              aria-autocomplete="list"
              aria-expanded={showResults}
              aria-controls={
                showResults
                  ? resultsId
                  : undefined
              }
              aria-activedescendant={
                showResults && activeIndex >= 0
                  ? `${resultsId}-${activeIndex}`
                  : undefined
              }
              placeholder="Buscar o añadir un producto..."
              leftIcon={<Search size={20} />}
              autoComplete="off"
              value={query}
              onChange={(event) =>
                updateQuery(event.target.value)
              }
              onFocus={() => setResultsOpen(true)}
              onBlur={() => {
                setResultsOpen(false)
                setActiveIndex(-1)
              }}
              onKeyDown={handleSearchKeyDown}
              fullWidth
            />

            {query && (
              <Button
                type="button"
                variant="ghost"
                aria-label="Limpiar producto"
                onClick={clearSearch}
              >
                <X size={20} aria-hidden="true" />
              </Button>
            )}
          </div>

          {/* SEARCH RESULTS */}

          {showResults && (
            <div
              id={resultsId}
              role="listbox"
              aria-label="Productos disponibles"
              className="add-shopping-item__results"
            >
              {inventoryMatches.length > 0 && (
                <div
                  role="group"
                  aria-label="En tu despensa"
                  className="add-shopping-item__result-group"
                >
                  <div
                    className="add-shopping-item__group-heading"
                    aria-hidden="true"
                  >
                    <House size={16} />
                    En tu despensa
                  </div>

                  {inventoryMatches.map(
                    (product, index) =>
                      renderProductOption(
                        product,
                        index,
                      ),
                  )}
                </div>
              )}

              {catalogMatches.length > 0 && (
                <div
                  role="group"
                  aria-label="Del catálogo"
                  className="add-shopping-item__result-group"
                >
                  <div
                    className="add-shopping-item__group-heading"
                    aria-hidden="true"
                  >
                    <LibraryBig size={16} />
                    Del catálogo
                  </div>

                  {catalogMatches.map(
                    (product, index) =>
                      renderProductOption(
                        product,
                        inventoryMatches.length +
                          index,
                      ),
                  )}
                </div>
              )}

              {/* FREE TEXT OPTION */}

              <div
                id={`${resultsId}-${orderedMatches.length}`}
                role="option"
                aria-selected={
                  activeIndex === orderedMatches.length
                }
                className={[
                  'add-shopping-item__option',
                  'add-shopping-item__custom-option',
                  activeIndex ===
                    orderedMatches.length &&
                    'add-shopping-item__option--active',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseDown={(event) =>
                  event.preventDefault()
                }
                onClick={selectCustomProduct}
              >
                <span
                  className="add-shopping-item__product-icon"
                  aria-hidden="true"
                >
                  <Plus size={24} />
                </span>

                <span className="add-shopping-item__product-info">
                  <span className="add-shopping-item__product-name">
                    Añadir «{query.trim()}»
                  </span>

                  <span className="add-shopping-item__product-meta">
                    Artículo de texto libre
                  </span>
                </span>
              </div>
            </div>
          )}

          {!query.trim() && !selected && (
            <p className="add-shopping-item__hint">
              Busca en tu despensa o catálogo,
              o añade un artículo libre.
            </p>
          )}

          {/* SELECTED PRODUCT */}

          {selected && (
            <>
              <div className="add-shopping-item__selected">
                <div className="add-shopping-item__selected-header">
                  <div
                    className="add-shopping-item__selected-icon"
                    aria-hidden="true"
                  >
                    <SelectedIcon strokeWidth={1.8} />
                  </div>

                  <div className="add-shopping-item__product-info">
                    <span className="add-shopping-item__product-name">
                      {selectedName}
                    </span>

                    <span className="add-shopping-item__product-meta">
                      {selectedProduct?.inventory
                        ? 'Vinculado a tu despensa'
                        : selectedProduct
                          ? 'Vinculado al catálogo'
                          : 'Artículo libre'}
                    </span>
                  </div>

                  <CircleCheck
                    size={22}
                    className="add-shopping-item__selected-check"
                    aria-hidden="true"
                  />
                </div>

                {selectedProduct &&
                  needsRestock(selectedProduct) && (
                    <div className="add-shopping-item__suggestion">
                      <Info
                        size={18}
                        aria-hidden="true"
                      />

                      <span>
                        Reposición sugerida:{' '}
                        <strong>
                          {getRecommendedQuantity(
                            selectedProduct,
                          )}
                          {' '}
                          {selectedProduct.unit}
                        </strong>
                      </span>
                    </div>
                  )}

                {/* QUANTITY CONTROL */}

                <div className="add-shopping-item__quantity">
                  <div className="add-shopping-item__quantity-stepper">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={
                        !validQuantity ||
                        quantityNumber <= 1
                      }
                      aria-label="Reducir cantidad"
                      onClick={() =>
                        changeQuantity(-1)
                      }
                    >
                      <Minus
                        size={18}
                        aria-hidden="true"
                      />
                    </Button>

                    <Input
                      ref={quantityRef}
                      type="number"
                      min={1}
                      max={Number.MAX_SAFE_INTEGER}
                      step={1}
                      aria-label="Cantidad"
                      value={quantity}
                      onChange={(event) =>
                        updateQuantity(
                          event.target.value,
                        )
                      }
                      required
                      fullWidth
                    />

                    <Button
                      type="button"
                      variant="secondary"
                      disabled={
                        !validQuantity ||
                        quantityNumber >=
                          Number.MAX_SAFE_INTEGER
                      }
                      aria-label="Aumentar cantidad"
                      onClick={() =>
                        changeQuantity(1)
                      }
                    >
                      <Plus
                        size={18}
                        aria-hidden="true"
                      />
                    </Button>
                  </div>

                  {selectedProduct && (
                    <span className="add-shopping-item__unit">
                      {selectedUnit}
                    </span>
                  )}
                </div>

                {quantityError && (
                  <p
                    className="add-shopping-item__error"
                    role="alert"
                  >
                    {quantityError}
                  </p>
                )}

                {/* CUSTOM PRODUCT FIELDS */}

                {selected.kind === 'custom' && (
                  <div className="add-shopping-item__custom-fields">
                    <div className="add-shopping-item__field">
                      <label htmlFor={unitId}>
                        Unidad de medida
                      </label>

                      <select
                        id={unitId}
                        value={customUnit}
                        onChange={(event) => {
                          setCustomUnit(
                            event.target.value,
                          )
                          setConfirmMergeId(undefined)
                          setError('')
                        }}
                      >
                        {customUnits.map((unit) => (
                          <option
                            key={unit}
                            value={unit}
                          >
                            {unit}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="add-shopping-item__field">
                      <label htmlFor={categoryId}>
                        Categoría
                      </label>

                      <select
                        id={categoryId}
                        value={customCategory}
                        onChange={(event) => {
                          setCustomCategory(
                            event.target.value,
                          )
                          setConfirmMergeId(undefined)
                        }}
                      >
                        {customCategories.map(
                          (category) => (
                            <option
                              key={category.name}
                              value={category.name}
                            >
                              {category.name}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* DUPLICATE DETECTION */}

              {duplicate && (
                <div className="add-shopping-item__duplicate">
                  <div className="add-shopping-item__duplicate-heading">
                    <Info
                      size={22}
                      aria-hidden="true"
                    />

                    <h3>
                      Este artículo ya está en tu lista
                    </h3>
                  </div>

                  <p>
                    Ya tienes {duplicate.quantity}
                    {' '}
                    {duplicate.unit} de {duplicate.name}
                    {' '}pendientes de comprar.
                  </p>

                  <div className="add-shopping-item__duplicate-preview">
                    <span>Nueva cantidad</span>

                    <strong>
                      {duplicate.quantity}
                      {' → '}
                      {mergeQuantityValid
                        ? mergedQuantity
                        : 'No válida'}
                    </strong>
                  </div>

                  {confirmMergeId === duplicate.id && (
                    <p>
                      Confirma que deseas sumar ambas
                      cantidades.
                    </p>
                  )}
                </div>
              )}

              {/* FORM ACTIONS */}

              <div className="add-shopping-item__actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (confirmMergeId) {
                      setConfirmMergeId(undefined)
                    } else {
                      clearSearch()
                    }
                  }}
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  leftIcon={
                    confirmMergeId
                      ? <Check size={19} />
                      : <Plus size={19} />
                  }
                  disabled={
                    !candidate ||
                    !mergeQuantityValid
                  }
                >
                  {duplicate
                    ? confirmMergeId === duplicate.id
                      ? 'Confirmar suma'
                      : 'Sumar cantidad'
                    : 'Añadir artículo'}
                </Button>
              </div>
            </>
          )}

          {/* FEEDBACK */}

          {error && (
            <p
              className="add-shopping-item__error"
              role="alert"
            >
              {error}
            </p>
          )}

          <div
            className="add-shopping-item__feedback"
            role="status"
          >
            {message && (
              <>
                <CircleCheck
                  size={19}
                  aria-hidden="true"
                />

                <span>{message}</span>
              </>
            )}
          </div>
        </form>
      </Card>
    </section>
  )
}
