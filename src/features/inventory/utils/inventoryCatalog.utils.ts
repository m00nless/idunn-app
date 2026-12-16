
import type {
  InventoryItemData,
} from '../types/inventory.types'

export function isAvailableCatalogProduct(
  entry: Pick<InventoryItemData, 'product'>,
  homeId: string,
): boolean {
  return (
    entry.product.archivedAt === null &&
    (
      entry.product.homeId === null ||
      entry.product.homeId === homeId
    )
  )
}
