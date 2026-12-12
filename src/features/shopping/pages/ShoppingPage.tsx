
import { useState } from 'react'

import {
  House,
  Package,
  Search,
} from 'lucide-react'

import { PageHeader } from '../../../shared/components/PageHeader'
import { Card } from '../../../shared/components/Card'
import { Input } from '../../../shared/components/Input'

import './ShoppingPage.css'

export function ShoppingPage() {
  const [productName, setProductName] =
    useState('')

  const [search, setSearch] =
    useState('')

  const [quantity, setQuantity] =
    useState('1')

  const quantityError =
    quantity.trim() === '' ||
    !Number.isSafeInteger(Number(quantity)) ||
    Number(quantity) <= 0
      ? 'Introduce una cantidad entera superior a cero.'
      : undefined

  return (
    <section className="shopping-page">

      <PageHeader
        eyebrow="Organiza tus compras"
        title="Lista de la compra"
        description="Todo lo que necesita tu hogar."
      />

      <Card
        padding="lg"
        className="shopping-page__demo"
      >
        <div className="shopping-page__demo-heading">
          <h2>Campos de entrada</h2>

          <p>
            Prueba de los componentes del sistema visual
            de Idunn.
          </p>
        </div>

        <Input
          label="Nombre del producto"
          placeholder="Ej. Leche entera"
          helperText="Introduce el artículo que necesitas comprar."
          leftIcon={<Package />}
          value={productName}
          onChange={(event) =>
            setProductName(event.target.value)
          }
          required
          fullWidth
        />

        <Input
          label="Buscar productos"
          type="search"
          placeholder="Buscar en la lista..."
          leftIcon={<Search />}
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          fullWidth
        />

        <Input
          label="Cantidad"
          type="number"
          min={1}
          step={1}
          value={quantity}
          onChange={(event) =>
            setQuantity(event.target.value)
          }
          error={quantityError}
          fullWidth
        />

        <Input
          label="Hogar actual"
          value="Mi hogar"
          leftIcon={<House />}
          disabled
          fullWidth
        />

      </Card>

    </section>
  )
}
