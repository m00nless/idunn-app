
import { useId } from 'react'

import './ProgressBar.css'

export type ProgressBarSize =
  | 'sm'
  | 'md'
  | 'lg'

export type ProgressBarVariant =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'featured'

export interface ProgressBarProps {
  value: number
  max?: number
  label?: string
  description?: string
  valueText?: string
  showValue?: boolean
  size?: ProgressBarSize
  variant?: ProgressBarVariant
  className?: string
  'aria-label'?: string
}

/* ========================================
   PROGRESS BAR
   ======================================== */

export function ProgressBar({
  value,
  max = 100,
  label,
  description,
  valueText,
  showValue = false,
  size = 'md',
  variant = 'primary',
  className = '',
  'aria-label': ariaLabel,
}: ProgressBarProps) {
  const generatedId = useId()

  const labelId = `${generatedId}-label`
  const descriptionId = `${generatedId}-description`

  const hasValidMax =
    Number.isFinite(max) && max > 0

  const safeMax = hasValidMax ? max : 1

  const safeValue =
    hasValidMax && Number.isFinite(value)
      ? Math.min(
          Math.max(value, 0),
          safeMax,
        )
      : 0

  const percentage =
    (safeValue / safeMax) * 100

  const roundedPercentage =
    percentage === 100
      ? 100
      : Math.min(
          99,
          Math.round(percentage),
        )

  const classes = [
    'idunn-progress',
    `idunn-progress--${size}`,
    `idunn-progress--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>

      {/* PROGRESS HEADER */}

      {(label || showValue) && (
        <div className="idunn-progress__header">

          {label && (
            <span
              id={labelId}
              className="idunn-progress__label"
            >
              {label}
            </span>
          )}

          {showValue && (
            <span
              className="idunn-progress__value"
              aria-hidden="true"
            >
              {roundedPercentage} %
            </span>
          )}

        </div>
      )}

      {/* PROGRESS TRACK */}

      <div
        className="idunn-progress__track"
        role="progressbar"
        aria-label={
          label
            ? undefined
            : ariaLabel ?? 'Progreso'
        }
        aria-labelledby={
          label ? labelId : undefined
        }
        aria-describedby={
          description
            ? descriptionId
            : undefined
        }
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        aria-valuetext={
          valueText ??
          `${roundedPercentage} %`
        }
      >
        <span
          className="idunn-progress__fill"
          style={{
            width: `${percentage}%`,
          }}
          aria-hidden="true"
        />
      </div>

      {/* DESCRIPTION */}

      {description && (
        <p
          id={descriptionId}
          className="idunn-progress__description"
        >
          {description}
        </p>
      )}

    </div>
  )
}
