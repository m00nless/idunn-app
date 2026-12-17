import {
  AlertTriangle,
  Apple,
  ArrowUpRight,
  Carrot,
  CircleCheck,
  CircleX,
  Egg,
  Milk,
  Package,
  Sandwich,
  Wheat,
} from 'lucide-react'

import { Link } from 'react-router'

import { Card } from '../../../../shared/components/Card'
import { Badge } from '../../../../shared/components/Badge'

import type {
  DashboardProduct,
  DashboardProductIcon,
} from '../../types/dashboard.types'

import {
  getStockPercentage,
  isLowStock,
} from '../../utils/dashboard.utils'

import './LowStockList.css'

export type LowStockProduct = DashboardProduct

export interface LowStockListProps {
  products: readonly LowStockProduct[]
  maxItems?: number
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
  DashboardProductIcon,
  typeof Package
>

/* ========================================
   LOW STOCK LIST
   ======================================== */

export function LowStockList({
  products,
  maxItems = 5,
  className = '',
}: LowStockListProps) {
  const lowStockProducts = products
    .filter(isLowStock)
    .sort(
      (first, second) =>
        getStockPercentage(first) -
        getStockPercentage(second),
    )

  const limit = Number.isFinite(maxItems)
    ? Math.max(1, Math.trunc(maxItems))
    : 5

  const visibleProducts =
    lowStockProducts.slice(0, limit)

  const hiddenProducts =
    lowStockProducts.length -
    visibleProducts.length

  const classes = [
    'low-stock-list',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section
      className={classes}
      aria-label="Productos que necesitan reposición"
    >
      {/* SECTION HEADER */}

      <header className="low-stock-list__header">
        <div className="low-stock-list__heading">
          <h2 className="low-stock-list__title">
            Necesitas reponer
          </h2>

          <p className="low-stock-list__description">
            Productos por debajo del stock mínimo.
          </p>
        </div>

        <Link
          to="inventory"
          className="low-stock-list__link"
        >
          Ver despensa

          <ArrowUpRight
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Link>
      </header>

      {/* PRODUCT CARD */}

      <Card padding="none">
        {visibleProducts.length === 0 ? (

          /* EMPTY STATE */

          <div className="low-stock-list__empty">
            <div className="low-stock-list__empty-icon">
              <CircleCheck
                size={32}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </div>

            <h3>Todo en equilibrio</h3>

            <p>
              No tienes productos por debajo del
              stock mínimo.
            </p>
          </div>

        ) : (

          /* PRODUCT LIST */

          <ul className="low-stock-list__items">
            {visibleProducts.map((product) => {
              const isOutOfStock =
                product.currentStock === 0

              const percentage =
                getStockPercentage(product)

              const ProductIcon =
                productIcons[
                  product.icon ?? 'package'
                ] ?? Package

              return (
                <li
                  key={product.id}
                  className="low-stock-list__item"
                >
                  {/* PRODUCT ICON */}

                  <div
                    className="low-stock-list__product-icon"
                    aria-hidden="true"
                  >
                    <ProductIcon />
                  </div>

                  {/* PRODUCT INFORMATION */}

                  <div className="low-stock-list__product">
                    <h3 className="low-stock-list__product-name">
                      {product.name}
                    </h3>

                    <p className="low-stock-list__quantity">
                      {product.currentStock} de{' '}
                      {product.minimumStock}{' '}
                      {product.unit}
                    </p>

                    {/* STOCK PROGRESS */}

                    <div
                      className="low-stock-list__track"
                      role="progressbar"
                      aria-label={`Stock de ${product.name} respecto al mínimo`}
                      aria-valuemin={0}
                      aria-valuemax={product.minimumStock}
                      aria-valuenow={product.currentStock}
                      aria-valuetext={`${product.currentStock} de ${product.minimumStock} ${product.unit}`}
                    >
                      <span
                        className="low-stock-list__fill"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* PRODUCT STATUS */}

                  <div className="low-stock-list__status">
                    <Badge
                      variant={
                        isOutOfStock
                          ? 'danger'
                          : 'warning'
                      }
                      size="sm"
                      icon={
                        isOutOfStock
                          ? <CircleX />
                          : <AlertTriangle />
                      }
                    >
                      {isOutOfStock
                        ? 'Agotado'
                        : 'Stock bajo'}
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>

        )}

        {/* ADDITIONAL PRODUCTS */}

        {hiddenProducts > 0 && (
          <footer className="low-stock-list__footer">
            <p>
              {hiddenProducts === 1
                ? '1 producto más necesita reposición.'
                : `${hiddenProducts} productos más necesitan reposición.`}
            </p>

            <Link
              to="inventory"
              className="low-stock-list__link"
            >
              Ver todos

              <ArrowUpRight
                size={16}
                aria-hidden="true"
              />
            </Link>
          </footer>
        )}
      </Card>
    </section>
  )
}
