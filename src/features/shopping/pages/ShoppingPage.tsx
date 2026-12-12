
import { useState } from 'react'

import {
  Apple,
  Egg,
  Milk,
  ShoppingBasket,
  Wheat,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Checkbox } from '../../../shared/components/Checkbox'
import { Button } from '../../../shared/components/Button'

import './ShoppingPage.css'

/* ========================================
   TEMPORARY DEMO DATA
   ======================================== */

const demoProducts = [
  {
    id: 'demo-1',
    name: 'Leche entera',
    quantity: '3 litros',
    icon: Milk,
    checked: false,
  },
  {
    id: 'demo-2',
    name: 'Huevos',
    quantity: '12 unidades',
    icon: Egg,
    checked: false,
  },
  {
    id: 'demo-3',
    name: 'Arroz',
    quantity: '2 paquetes',
    icon: Wheat,
    checked: true,
  },
  {
    id: 'demo-4',
    name: 'Manzanas',
    quantity: '6 unidades',
    icon: Apple,
    checked: false,
  },
]

/* ========================================
   SHOPPING PAGE - CHECKBOX DEMO
   ======================================== */

export function ShoppingPage() {
  const [products, setProducts] =
    useState(demoProducts)

  const [accepted, setAccepted] =
    useState(false)

  const completedCount = products.filter(
    (product) => product.checked,
  ).length

  const allChecked =
    products.length > 0 &&
    completedCount === products.length

  const someChecked =
    completedCount > 0 && !allChecked

  function toggleProduct(
    productId: string,
    checked: boolean,
  ) {
    setProducts((currentProducts) =>
      currentProducts.map((product) =>
        product.id === productId
          ? { ...product, checked }
          : product,
      ),
    )
  }

  function toggleAllProducts(
    checked: boolean,
  ) {
    setProducts((currentProducts) =>
      currentProducts.map((product) => ({
        ...product,
        checked,
      })),
    )
  }

  function resetDemo() {
    setProducts(demoProducts)
    setAccepted(false)
  }

  return (
    <section className="shopping-page">
      <PageHeader
        eyebrow="Organiza tus compras"
        title="Lista de la compra"
        description="Todo lo que necesita tu hogar."
      />

      {/* CHECKBOX DEMO */}

      <Card
        padding="lg"
        className="shopping-page__demo"
      >
        <div className="shopping-page__demo-heading">
          <h2>Mi próxima compra</h2>

          <p>
            Prueba del componente Checkbox
            de Idunn.
          </p>
        </div>

        {/* SHOPPING COUNTER */}

        <div className="shopping-page__demo-summary">
          <ShoppingBasket
            size={24}
            aria-hidden="true"
          />

          <span aria-live="polite">
            {completedCount} de {products.length}
            {' '}productos comprados
          </span>
        </div>

        {/* SELECT ALL */}

        <div className="shopping-page__select-all">
          <Checkbox
            label="Seleccionar todos"
            description="Marcar o desmarcar todos los productos."
            checked={allChecked}
            indeterminate={someChecked}
            onChange={(event) =>
              toggleAllProducts(
                event.target.checked,
              )
            }
          />
        </div>

        {/* PRODUCTS */}

        <ul className="shopping-page__demo-products">
          {products.map((product) => {
            const ProductIcon = product.icon

            return (
              <li
                key={product.id}
                className="shopping-page__demo-product"
              >
                <div
                  className="shopping-page__product-icon"
                  aria-hidden="true"
                >
                  <ProductIcon size={24} />
                </div>

                <Checkbox
                  label={product.name}
                  description={product.quantity}
                  checked={product.checked}
                  strikeThrough
                  onChange={(event) =>
                    toggleProduct(
                      product.id,
                      event.target.checked,
                    )
                  }
                />
              </li>
            )
          })}
        </ul>

        <Button
          variant="secondary"
          onClick={resetDemo}
          fullWidth
        >
          Restablecer demostración
        </Button>
      </Card>

      {/* ADDITIONAL CHECKBOX STATES */}

      <Card
        padding="lg"
        className="shopping-page__demo"
      >
        <div className="shopping-page__demo-heading">
          <h2>Estados adicionales</h2>

          <p>
            Comprobación de tamaños, validación
            y accesibilidad.
          </p>
        </div>

        <Checkbox
          label="Tamaño pequeño"
          size="sm"
        />

        <Checkbox
          label="Tamaño mediano"
          size="md"
          defaultChecked
        />

        <Checkbox
          label="Tamaño grande"
          size="lg"
        />

        <Checkbox
          label="Opción deshabilitada"
          disabled
        />

        <Checkbox
          label="Seleccionado y deshabilitado"
          defaultChecked
          disabled
        />

        <Checkbox
          label="Confirmar selección"
          checked={accepted}
          required
          error={
            accepted
              ? undefined
              : 'Debes confirmar esta opción.'
          }
          onChange={(event) =>
            setAccepted(event.target.checked)
          }
        />
      </Card>

    </section>
  )
}
