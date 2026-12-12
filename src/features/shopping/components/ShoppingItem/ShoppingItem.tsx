
import { useState } from 'react'

import type { FormEvent } from 'react'

import {
  Apple,
  Carrot,
  CircleCheck,
  Egg,
  EllipsisVertical,
  Milk,
  Minus,
  Package,
  Pencil,
  Plus,
  Sandwich,
  Trash2,
  Undo2,
  Wheat,
} from 'lucide-react'

import { Card } from '../../../../shared/components/Card'
import { Checkbox } from '../../../../shared/components/Checkbox'
import { Button } from '../../../../shared/components/Button'
import { Input } from '../../../../shared/components/Input'

import type {
  ShoppingCategoryIcon,
  ShoppingItemData,
  ShoppingItemChanges,
} from '../../types/shopping.types'

import {
  getShoppingProductSource,
  isValidShoppingQuantity,
} from '../../utils/shopping.utils'

import './ShoppingItem.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface ShoppingItemProps {
  item: ShoppingItemData

  onToggle: (
    id: string,
    purchased: boolean,
  ) => void

  onQuantityChange: (
    id: string,
    quantity: number,
  ) => void

  onEdit: (
    id: string,
    changes: ShoppingItemChanges,
  ) => string | void

  onRemove: (id: string) => void

  disabled?: boolean
  className?: string
}

/* ========================================
   CATEGORY ICONS
   ======================================== */

const categoryIcons = {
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

type ItemPanel =
  | 'none'
  | 'options'
  | 'edit'
  | 'remove'

/* ========================================
   SHOPPING ITEM
   ======================================== */

export function ShoppingItem({
  item,
  onToggle,
  onQuantityChange,
  onEdit,
  onRemove,
  disabled = false,
  className = '',
}: ShoppingItemProps) {
  const [panel, setPanel] =
    useState<ItemPanel>('none')

  const [draftName, setDraftName] =
    useState(item.name)

  const [draftQuantity, setDraftQuantity] =
    useState(String(item.quantity))

  const [draftUnit, setDraftUnit] =
    useState(item.unit)

  const [editError, setEditError] =
    useState('')

  const ProductIcon =
    categoryIcons[item.icon] ?? Package

  const source = getShoppingProductSource(item)

  const isLinked = source !== 'custom'

  const sourceLabel =
    source === 'inventory'
      ? 'Despensa'
      : source === 'catalog'
        ? 'Catálogo'
        : 'Artículo libre'

  const canEdit =
    !disabled && !item.purchased

  const quantityNumber = Number(draftQuantity)

  const quantityError =
    draftQuantity.trim() === '' ||
    !isValidShoppingQuantity(quantityNumber)
      ? 'Introduce una cantidad entera superior a cero.'
      : undefined

  const canSave =
    canEdit &&
    draftName.trim().length > 0 &&
    draftUnit.trim().length > 0 &&
    !quantityError

  const classes = [
    'shopping-item',
    `shopping-item--${item.icon}`,
    item.purchased && 'shopping-item--purchased',
    disabled && 'shopping-item--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  /* ========================================
     EVENT HANDLERS
     ======================================== */

  function handleToggle(purchased: boolean) {
    if (disabled) return

    setPanel('none')
    onToggle(item.id, purchased)
  }

  function changeQuantity(quantity: number) {
    if (
      !canEdit ||
      !isValidShoppingQuantity(quantity)
    ) {
      return
    }

    onQuantityChange(item.id, quantity)
  }

  function openEditor() {
    if (!canEdit) return

    setDraftName(item.name)
    setDraftQuantity(String(item.quantity))
    setDraftUnit(item.unit)
    setEditError('')
    setPanel('edit')
  }

  function saveChanges(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (!canSave) return

    const result = onEdit(item.id, {
      name: isLinked
        ? item.name
        : draftName.trim(),

      quantity: quantityNumber,

      unit: isLinked
        ? item.unit
        : draftUnit.trim(),
    })

    if (typeof result === 'string') {
      setEditError(result)
      return
    }

    setEditError('')
    setPanel('none')
  }

  function removeItem() {
    if (disabled) return

    setPanel('none')
    onRemove(item.id)
  }

  return (
    <Card
      padding="none"
      className={classes}
    >
      <div className="shopping-item__content">
        <div className="shopping-item__main">

          {/* PURCHASE CHECKBOX */}

          <div className="shopping-item__checkbox">
            <Checkbox
              checked={item.purchased}
              disabled={disabled}
              aria-label={
                item.purchased
                  ? `Volver a pendientes: ${item.name}`
                  : `Marcar como comprado: ${item.name}`
              }
              onChange={(event) =>
                handleToggle(
                  event.target.checked,
                )
              }
            />
          </div>

          {/* PRODUCT ICON */}

          <div
            className="shopping-item__icon"
            aria-hidden="true"
          >
            <ProductIcon strokeWidth={1.8} />
          </div>

          {/* PRODUCT INFORMATION */}

          <div className="shopping-item__info">
            <h3 className="shopping-item__name">
              {item.name}
            </h3>

            <p className="shopping-item__category">
              {item.category}
            </p>

            <p className="shopping-item__category">
              {sourceLabel}
            </p>
          </div>

          {/* OPTIONS */}

          <button
            type="button"
            className="shopping-item__icon-button shopping-item__options-button"
            aria-label={`Opciones de ${item.name}`}
            aria-expanded={panel !== 'none'}
            disabled={disabled}
            onClick={() =>
              setPanel((current) =>
                current === 'none'
                  ? 'options'
                  : 'none',
              )
            }
          >
            <EllipsisVertical
              size={22}
              aria-hidden="true"
            />
          </button>

          {/* QUANTITY CONTROL */}

          <div className="shopping-item__quantity">
            {item.purchased ? (
              <div className="shopping-item__purchased-quantity">
                <CircleCheck
                  size={18}
                  aria-hidden="true"
                />

                <span>
                  {item.quantity} {item.unit}
                </span>
              </div>
            ) : (
              <>
                <span className="shopping-item__quantity-label">
                  Cantidad
                </span>

                <div className="shopping-item__stepper">
                  <button
                    type="button"
                    className="shopping-item__stepper-button"
                    aria-label={`Reducir cantidad de ${item.name}`}
                    disabled={
                      !canEdit ||
                      item.quantity <= 1
                    }
                    onClick={() =>
                      changeQuantity(
                        item.quantity - 1,
                      )
                    }
                  >
                    <Minus
                      size={18}
                      aria-hidden="true"
                    />
                  </button>

                  <span
                    className="shopping-item__quantity-value"
                    aria-live="polite"
                  >
                    {item.quantity}
                  </span>

                  <button
                    type="button"
                    className="shopping-item__stepper-button"
                    aria-label={`Aumentar cantidad de ${item.name}`}
                    disabled={
                      !canEdit ||
                      item.quantity >=
                        Number.MAX_SAFE_INTEGER
                    }
                    onClick={() =>
                      changeQuantity(
                        item.quantity + 1,
                      )
                    }
                  >
                    <Plus
                      size={18}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <span className="shopping-item__unit">
                  {item.unit}
                </span>
              </>
            )}
          </div>
        </div>

        {/* CONTEXTUAL ACTIONS */}

        {panel === 'options' && !disabled && (
          <div className="shopping-item__panel">
            {item.purchased ? (
              <button
                type="button"
                className="shopping-item__menu-action"
                onClick={() => handleToggle(false)}
              >
                <Undo2
                  size={18}
                  aria-hidden="true"
                />
                Volver a pendientes
              </button>
            ) : (
              <button
                type="button"
                className="shopping-item__menu-action"
                onClick={openEditor}
              >
                <Pencil
                  size={18}
                  aria-hidden="true"
                />

                {isLinked
                  ? 'Editar cantidad'
                  : 'Editar producto'}
              </button>
            )}

            <button
              type="button"
              className="shopping-item__menu-action shopping-item__menu-action--danger"
              onClick={() => setPanel('remove')}
            >
              <Trash2
                size={18}
                aria-hidden="true"
              />
              Eliminar artículo
            </button>
          </div>
        )}

        {/* INLINE EDITOR */}

        {panel === 'edit' && canEdit && (
          <form
            className="shopping-item__panel shopping-item__editor"
            onSubmit={saveChanges}
          >
            <h4>
              {isLinked
                ? 'Editar cantidad'
                : 'Editar producto'}
            </h4>

            <Input
              label="Nombre del producto"
              value={draftName}
              readOnly={isLinked}
              helperText={
                isLinked
                  ? 'Producto vinculado al catálogo.'
                  : undefined
              }
              onChange={(event) =>
                setDraftName(event.target.value)
              }
              required
              fullWidth
            />

            <div className="shopping-item__editor-fields">
              <Input
                label="Cantidad"
                type="number"
                min={1}
                step={1}
                max={Number.MAX_SAFE_INTEGER}
                value={draftQuantity}
                error={quantityError}
                onChange={(event) =>
                  setDraftQuantity(
                    event.target.value,
                  )
                }
                required
                fullWidth
              />

              <Input
                label="Unidad"
                value={draftUnit}
                readOnly={isLinked}
                onChange={(event) =>
                  setDraftUnit(event.target.value)
                }
                required
                fullWidth
              />
            </div>

            {editError && (
              <p role="alert">
                {editError}
              </p>
            )}

            <div className="shopping-item__panel-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPanel('none')}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={!canSave}
              >
                Guardar cambios
              </Button>
            </div>
          </form>
        )}

        {/* DELETE CONFIRMATION */}

        {panel === 'remove' && !disabled && (
          <div className="shopping-item__panel shopping-item__confirmation">
            <div className="shopping-item__confirmation-heading">
              <Trash2
                size={22}
                aria-hidden="true"
              />

              <h4>¿Eliminar {item.name}?</h4>
            </div>

            <p>
              El artículo se eliminará de la lista
              de la compra, no del catálogo ni de
              la despensa.
            </p>

            <div className="shopping-item__panel-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPanel('none')}
              >
                Cancelar
              </Button>

              <Button
                type="button"
                variant="danger"
                onClick={removeItem}
              >
                Eliminar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
