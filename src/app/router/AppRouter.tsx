
import {
  Navigate,
  Route,
  Routes,
} from 'react-router'

import {
  HomeRoute,
} from './HomeRoute'

import {
  DashboardPage,
} from '../../features/dashboard/pages/DashboardPage'

import {
  InventoryPage,
} from '../../features/inventory/pages/InventoryPage'

import {
  ShoppingPage,
} from '../../features/shopping/pages/ShoppingPage'

/* ========================================
   IDUNN - APPLICATION ROUTER
   ======================================== */

export function AppRouter() {
  return (
    <Routes>

      {/* DEFAULT ROUTE */}

      <Route
        path="/"
        element={
          <Navigate
            to="/homes/demo"
            replace
          />
        }
      />

      {/* HOME ROUTES */}

      <Route
        path="/homes/:homeId"
        element={<HomeRoute />}
      >
        <Route
          index
          element={<DashboardPage />}
        />

        <Route
          path="inventory"
          element={<InventoryPage />}
        />

        <Route
          path="shopping"
          element={<ShoppingPage />}
        />
      </Route>

      {/* NOT FOUND */}

      <Route
        path="*"
        element={
          <h1>Página no encontrada</h1>
        }
      />

    </Routes>
  )
}
