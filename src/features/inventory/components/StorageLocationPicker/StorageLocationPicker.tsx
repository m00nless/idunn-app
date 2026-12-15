
import {
  Archive,
  Boxes,
  CircleCheck,
  MapPinOff,
  Refrigerator,
  Snowflake,
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'

import type {
  StorageLocation,
} from '../../types/inventory.types'

import {
  STORAGE_LOCATIONS,
  STORAGE_LOCATION_OPTIONS,
  UNASSIGNED_LOCATION_LABEL,
} from '../../constants/inventory.constants'

import './StorageLocationPicker.css'

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface StorageLocationPickerProps {
  value: StorageLocation | null

  onChange: (
    location: StorageLocation | null,
  ) => void

  label?: string

  disabled?: boolean

  className?: string
}

/* ========================================
   LOCATION ICONS
   ======================================== */

const locationIcons: Record<
  StorageLocation,
  LucideIcon
> = {
  fridge: Refrigerator,
  freezer: Snowflake,
  pantry: Archive,
  other: Boxes,
}

/* ========================================
   LOCATION OPTIONS
   ======================================== */

const locationOptions = [
  ...STORAGE_LOCATION_OPTIONS.map(
    (location) => ({
      value: location,

      label:
        STORAGE_LOCATIONS[location].label,

      icon:
        locationIcons[location],
    }),
  ),

  {
    value: null,
    label: UNASSIGNED_LOCATION_LABEL,
    icon: MapPinOff,
  },
]

/* ========================================
   STORAGE LOCATION PICKER
   ======================================== */

export function StorageLocationPicker({
  value,
  onChange,

  label = 'Ubicación',

  disabled = false,

  className = '',
}: StorageLocationPickerProps) {
  const classes = [
    'storage-location-picker',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <fieldset
      className={classes}
      disabled={disabled}
    >

      <legend>{label}</legend>

      <div className="storage-location-picker__grid">

        {locationOptions.map((option) => {
          const LocationIcon = option.icon

          const selected =
            value === option.value

          return (
            <button
              key={option.value ?? 'unassigned'}
              type="button"
              className={[
                'storage-location-picker__option',

                selected &&
                  'storage-location-picker__option--selected',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={selected}
              onClick={() =>
                onChange(option.value)
              }
            >

              <LocationIcon
                className="storage-location-picker__icon"
                size={21}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span className="storage-location-picker__label">
                {option.label}
              </span>

              {selected && (
                <CircleCheck
                  className="storage-location-picker__check"
                  size={16}
                  aria-hidden="true"
                />
              )}

            </button>
          )
        })}

      </div>

    </fieldset>
  )
}
