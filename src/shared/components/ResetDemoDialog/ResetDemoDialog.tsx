
import {
  ClipboardCheck,
  History,
  Package,
  RefreshCw,
  ShoppingCart,
  TriangleAlert,
} from 'lucide-react'

import { Button } from '../Button'
import { Dialog } from '../Dialog'

import './ResetDemoDialog.css'

/* =========================================
   IDUNN - RESET DEMO DIALOG
   FOREST PREMIUM
   ========================================= */

export interface ResetDemoDialogProps {
  open: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ResetDemoDialog({
  open,
  onConfirm,
  onClose,
}: ResetDemoDialogProps) {
  return (
    <Dialog
      open={open}
      title="Restablecer demostración"
      description="Esta acción afecta a todo el hogar."
      icon={<TriangleAlert strokeWidth={1.8} />}
      size="sm"
      onClose={onClose}
    >
      <div className="idunn-reset-demo">

        <p className="idunn-reset-demo__description">
          Se perderán los cambios realizados
          en los datos compartidos de demostración.
        </p>

        <ul className="idunn-reset-demo__scope">

          <li>
            <Package
              size={20}
              aria-hidden="true"
            />

            <span>
              Existencias y productos de despensa
            </span>
          </li>

          <li>
            <History
              size={20}
              aria-hidden="true"
            />

            <span>
              Historial de movimientos
            </span>
          </li>

          <li>
            <ShoppingCart
              size={20}
              aria-hidden="true"
            />

            <span>
              Lista de la compra compartida
            </span>
          </li>

          <li>
            <ClipboardCheck
              size={20}
              aria-hidden="true"
            />

            <span>
              Registro de compras incorporadas
            </span>
          </li>

        </ul>

        <div className="idunn-reset-demo__warning">
          <TriangleAlert
            size={18}
            aria-hidden="true"
          />

          <p>
            Esta operación no se puede deshacer.
          </p>
        </div>

        <div className="idunn-reset-demo__actions">

          <Button
            type="button"
            variant="secondary"
            fullWidth
            autoFocus
            onClick={onClose}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            variant="danger"
            fullWidth
            leftIcon={<RefreshCw size={17} />}
            onClick={onConfirm}
          >
            Restablecer
          </Button>

        </div>

      </div>
    </Dialog>
  )
}
