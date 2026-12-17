import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  createHomeDataFixture,
  deepFreeze,
} from '../../../app/providers/HomeDataProvider/tests/homeData.fixture'

import {
  selectShoppingItems,
  selectShoppingRestockItems,
} from '../../shopping/utils/shopping.selectors'

import type {
  ShoppingItemData,
} from '../../shopping/types/shopping.types'

import type {
  InventoryItemData,
} from '../types/inventory.types'

import {
  selectInventoryItems,
} from './inventory.selectors'

import {
  createShoppingItemFromInventory,
  getInventoryShoppingInformation,
  createInventoryShoppingConfirmation,
  isInventoryShoppingConfirmationValid,
} from './inventoryShopping.utils'

/* ========================================
   TEST HELPERS
   ======================================== */

const HOME_ID = 'demo'

function createInventoryItem(
  productId = 'product-1',
): InventoryItemData {
  const state = createHomeDataFixture()

  const item = selectInventoryItems(state).find(
    (entry) => entry.productId === productId,
  )

  if (!item) {
    throw new Error(
      `Inventory fixture not found: ${productId}`,
    )
  }

  return item
}

function createPendingMilk():
  ShoppingItemData {
  const state = createHomeDataFixture()

  const item = selectShoppingItems(state).find(
    (entry) => entry.id === 'demo-1',
  )

  if (!item) {
    throw new Error(
      'Pending milk fixture not found.',
    )
  }

  return item
}

function getInformation(
  item: InventoryItemData,
  shoppingItems?: readonly ShoppingItemData[],
  restockItems?: readonly ShoppingItemData[],
) {
  const state = createHomeDataFixture()

  const result =
    getInventoryShoppingInformation(
      item,
      shoppingItems ??
        selectShoppingItems(state),
      restockItems ??
        selectShoppingRestockItems(state),
      HOME_ID,
    )

  if (result.status !== 'valid') {
    throw new Error(result.message)
  }

  return result.information
}

function requireConfirmation(
  duplicate = createPendingMilk(),
  quantity = 2,
) {
  const confirmation =
    createInventoryShoppingConfirmation(
      duplicate,
      quantity,
    )

  if (!confirmation) {
    throw new Error(
      'Expected a valid confirmation.',
    )
  }

  return confirmation
}

/* ========================================
   INVENTORY TO SHOPPING ADAPTER
   ======================================== */

describe(
  'createShoppingItemFromInventory',
  () => {
    it('IS01 - should preserve product and inventory identity', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          item,
          2,
          HOME_ID,
        )

      expect(result).toEqual({
        status: 'valid',
        item: {
          productId: 'product-1',
          homeProductId: 'inventory-1',
          name: 'Leche entera',
          quantity: 2,
          unit: 'litros',
          category: 'Lácteos',
          icon: 'milk',
        },
      })
    })

    it('IS02 - should preserve canonical plural units', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          item,
          1,
          HOME_ID,
        )

      expect(result).toMatchObject({
        status: 'valid',
        item: {
          quantity: 1,
          unit: 'litros',
        },
      })
    })

    it('IS03 - should support products without category', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          {
            ...item,
            categoryName: null,
          },
          1,
          HOME_ID,
        )

      expect(result).toMatchObject({
        status: 'valid',
        item: {
          category: 'Sin categoría',
        },
      })
    })

    it('IS04 - should reject inventory from another home', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          {
            ...item,
            homeId: 'another-home',
          },
          1,
          HOME_ID,
        )

      expect(result.status).toBe('error')
    })

    it('IS05 - should reject archived products', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          {
            ...item,
            product: {
              ...item.product,
              archivedAt:
                '2026-12-17T10:00:00.000Z',
            },
          },
          1,
          HOME_ID,
        )

      expect(result.status).toBe('error')
    })

    it('IS06 - should reject private products from another home', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          {
            ...item,
            product: {
              ...item.product,
              homeId: 'another-home',
            },
          },
          1,
          HOME_ID,
        )

      expect(result.status).toBe('error')
    })

    it('IS07 - should accept private products from the current home', () => {
      const item = createInventoryItem()

      const result =
        createShoppingItemFromInventory(
          {
            ...item,
            product: {
              ...item.product,
              homeId: HOME_ID,
            },
          },
          1,
          HOME_ID,
        )

      expect(result.status).toBe('valid')
    })

    it('IS08 - should reject inconsistent product identity', () => {
      const item = createInventoryItem()

      const invalidItems = [
        {
          ...item,
          id: '',
        },
        {
          ...item,
          productId: '',
        },
        {
          ...item,
          productId: 'different-product',
        },
      ]

      for (const invalidItem of invalidItems) {
        const result =
          createShoppingItemFromInventory(
            invalidItem,
            1,
            HOME_ID,
          )

        expect(result.status).toBe('error')
      }
    })

    it('IS09 - should reject invalid quantities', () => {
      const item = createInventoryItem()

      const invalidQuantities = [
        0,
        -1,
        1.5,
        Number.NaN,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        Number.MAX_SAFE_INTEGER + 1,
      ]

      for (
        const quantity of invalidQuantities
      ) {
        const result =
          createShoppingItemFromInventory(
            item,
            quantity,
            HOME_ID,
          )

        expect(result.status).toBe('error')
      }
    })

    it('IS10 - should not mutate the source inventory item', () => {
      const item = createInventoryItem()

      const original = structuredClone(item)

      deepFreeze(item)

      const result =
        createShoppingItemFromInventory(
          item,
          2,
          HOME_ID,
        )

      expect(result.status).toBe('valid')

      expect(item).toEqual(original)
    })
  },
)

/* ========================================
   RESTOCK INFORMATION
   ======================================== */

describe(
  'getInventoryShoppingInformation',
  () => {
    it('IS11 - should recommend the missing quantity when restock is needed', () => {
      const item = createInventoryItem(
        'product-12',
      )

      const information =
        getInformation(item)

      expect(information.restock).toMatchObject({
        status: 'needed',
        currentStock: 0,
        minimumStock: 4,
        shortage: 4,
        pendingQuantity: 0,
        purchasedQuantity: 0,
        missingQuantity: 4,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(4)

      expect(information.duplicate).toBeNull()
    })

    it('IS12 - should detect covered restock and an existing duplicate', () => {
      const item = createInventoryItem(
        'product-1',
      )

      const information =
        getInformation(item)

      expect(information.restock).toMatchObject({
        status: 'covered',
        currentStock: 1,
        minimumStock: 3,
        shortage: 2,
        pendingQuantity: 3,
        missingQuantity: 0,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(1)

      expect(information.duplicate).toMatchObject({
        id: 'demo-1',
        quantity: 3,
      })
    })

    it('IS13 - should detect purchases pending inventory application', () => {
      const item = createInventoryItem(
        'product-5',
      )

      const information =
        getInformation(item)

      expect(information.restock).toMatchObject({
        status: 'review',
        currentStock: 0,
        minimumStock: 2,
        purchasedQuantity: 2,
        pendingQuantity: 0,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(1)

      expect(information.duplicate).toBeNull()
    })

    it('IS14 - should allow voluntary purchases with sufficient stock', () => {
      const item = createInventoryItem(
        'product-7',
      )

      const information =
        getInformation(item)

      expect(information.restock).toMatchObject({
        status: 'sufficient',
        currentStock: 4,
        minimumStock: 3,
        shortage: 0,
        missingQuantity: 0,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(1)

      expect(information.duplicate).not.toBeNull()
    })

    it('IS15 - should exclude already applied purchases from restock information', () => {
      const item = createInventoryItem(
        'product-5',
      )

      const state = createHomeDataFixture()

      const shoppingItems =
        selectShoppingItems(state)

      const restockItems =
        shoppingItems.filter(
          (entry) => entry.id !== 'demo-4',
        )

      const information =
        getInformation(
          item,
          shoppingItems,
          restockItems,
        )

      expect(information.restock).toMatchObject({
        status: 'needed',
        purchasedQuantity: 0,
        missingQuantity: 2,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(2)

      expect(information.duplicate).toBeNull()
    })

    it('IS16 - should calculate only the remaining restock quantity', () => {
      const item = createInventoryItem()

      const pendingMilk = {
        ...createPendingMilk(),
        quantity: 1,
      }

      const information =
        getInformation(
          {
            ...item,
            stock: 0,
            minStock: 5,
          },
          [pendingMilk],
          [pendingMilk],
        )

      expect(information.restock).toMatchObject({
        status: 'needed',
        shortage: 5,
        pendingQuantity: 1,
        missingQuantity: 4,
      })

      expect(
        information.recommendedQuantity,
      ).toBe(4)
    })

    it('IS17 - should reject invalid inventory information', () => {
      const item = createInventoryItem()

      const invalidItems = [
        {
          ...item,
          homeId: 'another-home',
        },
        {
          ...item,
          stock: -1,
        },
        {
          ...item,
          minStock: -1,
        },
      ]

      for (const invalidItem of invalidItems) {
        const result =
          getInventoryShoppingInformation(
            invalidItem,
            [],
            [],
            HOME_ID,
          )

        expect(result.status).toBe('error')
      }
    })

    it('IS18 - should preserve source data and return an independent duplicate', () => {
      const item = createInventoryItem()

      const duplicate = createPendingMilk()

      const items = [duplicate]

      const originalItem =
        structuredClone(item)

      const originalItems =
        structuredClone(items)

      deepFreeze(item)
      deepFreeze(items)

      const information =
        getInformation(
          item,
          items,
          items,
        )

      expect(information.duplicate).toEqual(
        duplicate,
      )

      expect(information.duplicate).not.toBe(
        duplicate,
      )

      expect(item).toEqual(originalItem)

      expect(items).toEqual(originalItems)
    })
  },
)

/* ========================================
   DUPLICATE CONFIRMATIONS
   ======================================== */

describe(
  'Inventory shopping confirmations',
  () => {
    it('IS19 - should capture the confirmed quantities', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        createInventoryShoppingConfirmation(
          duplicate,
          2,
        )

      expect(confirmation).toEqual({
        itemId: 'demo-1',
        currentQuantity: 3,
        additionalQuantity: 2,
        resultingQuantity: 5,
      })
    })

    it('IS20 - should reject purchased items', () => {
      const duplicate = {
        ...createPendingMilk(),
        purchased: true,
      }

      expect(
        createInventoryShoppingConfirmation(
          duplicate,
          2,
        ),
      ).toBeNull()
    })

    it('IS21 - should reject invalid current or additional quantities', () => {
      const duplicate = createPendingMilk()

      expect(
        createInventoryShoppingConfirmation(
          {
            ...duplicate,
            quantity: 0,
          },
          2,
        ),
      ).toBeNull()

      for (
        const quantity of [
          0,
          -1,
          1.5,
          Number.NaN,
        ]
      ) {
        expect(
          createInventoryShoppingConfirmation(
            duplicate,
            quantity,
          ),
        ).toBeNull()
      }
    })

    it('IS22 - should reject quantity overflow', () => {
      const duplicate = {
        ...createPendingMilk(),
        quantity: Number.MAX_SAFE_INTEGER,
      }

      expect(
        createInventoryShoppingConfirmation(
          duplicate,
          1,
        ),
      ).toBeNull()
    })

    it('IS23 - should accept an unchanged confirmation', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        requireConfirmation(duplicate, 2)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          duplicate,
          2,
        ),
      ).toBe(true)
    })

    it('IS24 - should reject missing confirmation or duplicate', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        requireConfirmation(duplicate, 2)

      expect(
        isInventoryShoppingConfirmationValid(
          null,
          duplicate,
          2,
        ),
      ).toBe(false)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          null,
          2,
        ),
      ).toBe(false)
    })

    it('IS25 - should reject a changed duplicate identity', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        requireConfirmation(duplicate, 2)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          {
            ...duplicate,
            id: 'another-shopping-item',
          },
          2,
        ),
      ).toBe(false)
    })

    it('IS26 - should reject changed or inconsistent quantities', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        requireConfirmation(duplicate, 2)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          {
            ...duplicate,
            quantity: 4,
          },
          2,
        ),
      ).toBe(false)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          duplicate,
          3,
        ),
      ).toBe(false)

      expect(
        isInventoryShoppingConfirmationValid(
          {
            ...confirmation,
            resultingQuantity: 99,
          },
          duplicate,
          2,
        ),
      ).toBe(false)
    })

    it('IS27 - should reject a duplicate that is no longer pending', () => {
      const duplicate = createPendingMilk()

      const confirmation =
        requireConfirmation(duplicate, 2)

      expect(
        isInventoryShoppingConfirmationValid(
          confirmation,
          {
            ...duplicate,
            purchased: true,
          },
          2,
        ),
      ).toBe(false)
    })
  },
)