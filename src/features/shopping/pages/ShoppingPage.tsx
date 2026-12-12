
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
import { ProgressBar } from '../../../shared/components/ProgressBar'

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
   SHOPPING PAGE - PROGRESS BAR DEMO
   ======================================== */

export function ShoppingPage() {
  const [products, setProducts] =
    useState(demoProducts)

  const totalCount = products.length

  const completedCount = products.filter(
    (product) => product.checked,
  ).length

  const pendingCount =
    totalCount - completedCount

  const allChecked =
    totalCount > 0 &&
    completedCount === totalCount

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
  }

  return (
    <section className="shopping-page">

      <PageHeader
        eyebrow="Organiza tus compras"
        title="Lista de la compra"
        description="Todo lo que necesita tu hogar."
      />

      {/* SHOPPING DEMO */}

      <Card
        padding="lg"
        className="shopping-page__demo"
      >
        <div className="shopping-page__demo-heading">
          <h2>Mi próxima compra</h2>

          <p>
            Prueba de los componentes Checkbox
            y ProgressBar de Idunn.
          </p>
        </div>

        {/* FEATURED SHOPPING SUMMARY */}

        <div className="shopping-page__demo-summary">

          <div className="shopping-page__summary-heading">
            <ShoppingBasket
              size={28}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <h3 aria-live="polite">
              {totalCount === 0
                ? 'Tu lista está vacía'
                : allChecked
                  ? 'Compra completada'
                  : `${pendingCount} ${
                      pendingCount === 1
                        ? 'pendiente'
                        : 'pendientes'
                    }`}
            </h3>
          </div>

          <ProgressBar
            value={completedCount}
            max={totalCount}
            label="Progreso de la compra"
            description={`${completedCount} de ${totalCount} productos comprados`}
            valueText={`${completedCount} de ${totalCount} productos comprados`}
            variant="featured"
            showValue
          />

        </div>

        {/* SELECT ALL */}

        <div className="shopping-page__select-all">
          <Checkbox
            label="Seleccionar todos"
            description="Marcar o desmarcar todos los productos."
            checked={allChecked}
            indeterminate={someChecked}
            disabled={totalCount === 0}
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

      {/* PROGRESS BAR VARIANTS */}

      <Card
        padding="lg"
        className="shopping-page__demo"
      >
        <div className="shopping-page__demo-heading">
          <h2>Variantes de progreso</h2>

          <p>
            Estados y tamaños del sistema visual
            de Idunn.
          </p>
        </div>

        <ProgressBar
          value={65}
          label="Progreso general"
          variant="primary"
          showValue
        />

        <ProgressBar
          value={100}
          label="Compra completada"
          variant="success"
          showValue
        />

        <ProgressBar
          value={35}
          label="Stock bajo"
          variant="warning"
          size="sm"
          showValue
        />

        <ProgressBar
          value={10}
          label="Stock crítico"
          variant="danger"
          size="sm"
          showValue
        />

        <ProgressBar
          value={0}
          label="Sin progreso"
          showValue
        />

        <ProgressBar
          value={75}
          label="Progreso destacado"
          size="lg"
          showValue
        />

      </Card>

    </section>
  )
}
