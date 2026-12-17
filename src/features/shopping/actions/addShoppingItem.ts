import type {
  HomeDataAction,
  HomeMutationResult,
} from '../../../app/providers/HomeDataProvider'

import type {
  NewShoppingItem,
  AddShoppingItemResult,
} from '../types/shopping.types'

/* =========================================
   SHARED SHOPPING ACTION TYPES
   ========================================= */

type ExecuteHomeAction = (
  action: HomeDataAction,
) => HomeMutationResult

/* =========================================
   ADD SHOPPING ITEM

   Shared operation for shopping and inventory.

   Responsibilities:
   - Generate item identifier.
   - Execute shared home mutation.
   - Preserve validation errors.
   - Return duplicate information.
   - Identify added or merged items.

   Does not manage local interface state.
   ========================================= */

export function addShoppingItem(
  executeAction: ExecuteHomeAction,
  item: NewShoppingItem,
  mergeId?: string,
): AddShoppingItemResult {
  const itemId = crypto.randomUUID()

  const result = executeAction({
    type: 'shopping/add',

    payload: {
      item,
      itemId,

      ...(mergeId !== undefined
        ? { mergeId }
        : {}),
    },
  })

  /* =======================================
     VALIDATION ERROR
     ======================================= */

  if (result.status === 'error') {
    return {
      status: 'error',
      message: result.message,
    }
  }

  /* =======================================
     DUPLICATE ITEM
     ======================================= */

  if (result.status === 'duplicate') {
    return {
      status: 'duplicate',
      item: result.item,
    }
  }

  /* =======================================
     SUCCESSFUL MUTATION
     ======================================= */

  const wasAdded =
    result.state.shoppingItems.some(
      (entry) => entry.id === itemId,
    )

  return {
    status: wasAdded
      ? 'added'
      : 'merged',
  }
}