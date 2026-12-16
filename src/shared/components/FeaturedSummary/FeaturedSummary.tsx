
import type { ReactNode } from 'react'

import { Sprout } from 'lucide-react'

import { Card } from '../Card'
import { ProgressBar } from '../ProgressBar'

import './FeaturedSummary.css'

/* ========================================
   FEATURED SUMMARY TYPES
   ======================================== */

export type FeaturedSummaryIllustration =
  | 'brand'
  | 'pantry'

export type FeaturedSummaryMetricVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'

export interface FeaturedSummaryMetric {
  id: string
  label: string
  value: number | string
  icon?: ReactNode

  variant?: FeaturedSummaryMetricVariant
}

export interface FeaturedSummaryProgress {
  value: number
  max: number
  label: string
  valueText?: string
  showValue?: boolean
}

/* ========================================
   COMPONENT PROPS
   ======================================== */

export interface FeaturedSummaryProps {
  eyebrow: string
  eyebrowIcon?: ReactNode

  title: string
  description?: string
  context?: ReactNode

  illustration?: FeaturedSummaryIllustration

  showIllustrationProgress?: boolean

  metrics?: readonly FeaturedSummaryMetric[]

  progress?: FeaturedSummaryProgress

  footer?: ReactNode
  actions?: ReactNode

  className?: string
}

/* ========================================
   NORMALIZE PROGRESS
   ======================================== */

function getProgressRatio(
  progress?: FeaturedSummaryProgress,
): number {
  if (
    !progress ||
    !Number.isFinite(progress.value) ||
    !Number.isFinite(progress.max) ||
    progress.max <= 0
  ) {
    return 0
  }

  return Math.min(
    1,
    Math.max(
      0,
      progress.value / progress.max,
    ),
  )
}

/* ========================================
   PANTRY ILLUSTRATION
   ======================================== */

function PantryIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      focusable="false"
      aria-hidden="true"
      className="featured-summary__pantry"
    >
      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Pantry frame */}

        <rect
          x="6"
          y="6"
          width="52"
          height="52"
          rx="4"
        />

        {/* Shelves */}

        <path d="M6 24H58" />
        <path d="M6 41H58" />

        {/* Upper products */}

        <path d="M12 23V13H21V23" />
        <path d="M27 23V9H36V23" />
        <path d="M42 23V14H51V23" />

        {/* Middle products */}

        <rect
          x="12"
          y="30"
          width="15"
          height="10"
          rx="2"
        />

        <rect
          x="37"
          y="29"
          width="15"
          height="11"
          rx="2"
        />

        {/* Lower products */}

        <path d="M12 57V47H28V57" />
        <path d="M38 57V48H51V57" />
      </g>

      {/* Gold detail */}

      <rect
        x="39"
        y="31"
        width="11"
        height="7"
        rx="1"
        fill="var(--color-gold)"
      />
    </svg>
  )
}

/* ========================================
   BRAND ARTWORK
   ======================================== */

interface SummaryArtworkProps {
  illustration: FeaturedSummaryIllustration
  ratio: number
  showProgress: boolean
}

function SummaryArtwork({
  illustration,
  ratio,
  showProgress,
}: SummaryArtworkProps) {
  const circumference =
    2 * Math.PI * 49

  return (
    <div
      className="featured-summary__artwork"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        focusable="false"
        className="featured-summary__rings"
      >
        {/* Outer decorative ring */}

        <circle
          cx="60"
          cy="60"
          r="56"
          stroke="var(--color-featured-border)"
          strokeWidth="1"
        />

        {/* Inner ring */}

        <circle
          cx="60"
          cy="60"
          r="49"
          stroke="var(--color-featured-border)"
          strokeWidth="2"
        />

        {/* Optional progress ring */}

        {showProgress && (
          <circle
            cx="60"
            cy="60"
            r="49"
            stroke="var(--color-featured-accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={
              circumference * (1 - ratio)
            }
            transform="rotate(-90 60 60)"
            opacity={ratio === 0 ? 0 : 1}
            className="featured-summary__ring-progress"
          />
        )}

        {/* Decorative gold accent */}

        <circle
          cx="99"
          cy="20"
          r="3.5"
          fill="var(--color-gold)"
        />
      </svg>

      {/* Brand tile */}

      <div className="featured-summary__brand-tile">
        {illustration === 'pantry' ? (
          <PantryIllustration />
        ) : (
          <Sprout
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  )
}

/* ========================================
   FEATURED SUMMARY
   ======================================== */

export function FeaturedSummary({
  eyebrow,
  eyebrowIcon,

  title,
  description,
  context,

  illustration = 'brand',

  showIllustrationProgress = false,

  metrics = [],

  progress,

  footer,
  actions,

  className = '',
}: FeaturedSummaryProps) {
  const ratio = getProgressRatio(progress)

  const classes = [
    'featured-summary',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Card
      variant="featured"
      padding="lg"
      className={classes}
    >
      {/* SUMMARY HEADER */}

      <div className="featured-summary__header">

        {/* TEXT CONTENT */}

        <div className="featured-summary__intro">

          <div className="featured-summary__eyebrow">

            {eyebrowIcon && (
              <span
                className="featured-summary__eyebrow-icon"
                aria-hidden="true"
              >
                {eyebrowIcon}
              </span>
            )}

            <span>{eyebrow}</span>

          </div>

          <div
            className="featured-summary__heading"
            aria-live="polite"
            aria-atomic="true"
          >
            <h2>{title}</h2>

            {description && (
              <p>{description}</p>
            )}
          </div>

          {context && (
            <div className="featured-summary__context">
              {context}
            </div>
          )}

        </div>

        {/* BRAND ARTWORK */}

        <SummaryArtwork
          illustration={illustration}
          ratio={ratio}
          showProgress={
            showIllustrationProgress
          }
        />

      </div>

      {/* METRICS */}

      {metrics.length > 0 && (
        <dl className="featured-summary__metrics">

          {metrics.map((metric) => (
            <div
              key={metric.id}
              className={[
                'featured-summary__metric',
                `featured-summary__metric--${
                  metric.variant ?? 'neutral'
                }`,
              ].join(' ')}
            >

              {metric.icon && (
                <span
                  className="featured-summary__metric-icon"
                  aria-hidden="true"
                >
                  {metric.icon}
                </span>
              )}

              <dt>{metric.label}</dt>

              <dd>{metric.value}</dd>

            </div>
          ))}

        </dl>
      )}

      {/* PROGRESS */}

      {(progress || footer) && (
        <div className="featured-summary__progress">

          {progress && (
            <ProgressBar
              value={progress.value}
              max={progress.max}
              label={progress.label}
              valueText={progress.valueText}
              showValue={
                progress.showValue ?? true
              }
              variant="featured"
              size="md"
            />
          )}

          {footer && (
            <div className="featured-summary__footer">
              {footer}
            </div>
          )}

        </div>
      )}

      {/* ACTIONS */}

      {actions && (
        <div className="featured-summary__actions">
          {actions}
        </div>
      )}

    </Card>
  )
}
