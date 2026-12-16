
import {
  describe,
  expect,
  it,
} from 'vitest'

describe('Idunn - Testing environment', () => {
  it('should execute TypeScript tests', () => {
    const currentStock = 3
    const purchasedQuantity = 2

    const nextStock =
      currentStock + purchasedQuantity

    expect(nextStock).toBe(5)
  })

  it('should support immutable state updates', () => {
    const original = {
      stock: 3,
    }

    const updated = {
      ...original,
      stock: 5,
    }

    expect(original.stock).toBe(3)

    expect(updated.stock).toBe(5)

    expect(updated).not.toBe(original)
  })

  it('should generate valid identifiers', () => {
    const id = crypto.randomUUID()

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
  })
})
