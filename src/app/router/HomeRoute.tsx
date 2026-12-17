
import {
  Navigate,
  useParams,
} from 'react-router'

import {
  HomeDataProvider,
} from '../providers/HomeDataProvider'

import {
  HomeLayout,
} from '../layouts/HomeLayout'

/* ========================================
   IDUNN - HOME ROUTE
   ======================================== */

const DEMO_HOME_ID = 'demo'

export function HomeRoute() {
  const { homeId } = useParams<'homeId'>()

  /* ======================================
     DEMONSTRATION HOME VALIDATION
     ====================================== */

  if (homeId !== DEMO_HOME_ID) {
    return (
      <Navigate
        to={`/homes/${DEMO_HOME_ID}`}
        replace
      />
    )
  }

  /* ======================================
     SHARED HOME STATE
     ====================================== */

  return (
    <HomeDataProvider key={homeId}>
      <HomeLayout />
    </HomeDataProvider>
  )
}
