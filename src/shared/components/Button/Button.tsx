
import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';

import './Button.css';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'ghost';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const classes = [
    'idunn-button',
    `idunn-button--${variant}`,
    `idunn-button--${size}`,
    fullWidth && 'idunn-button--full-width',
    loading && 'idunn-button--loading',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <span
          className="idunn-button__spinner"
          aria-hidden="true"
        />
      ) : (
        leftIcon && (
          <span
            className="idunn-button__icon"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )
      )}

      <span className="idunn-button__label">
        {loading && loadingText
          ? loadingText
          : children}
      </span>

      {!loading && rightIcon && (
        <span
          className="idunn-button__icon"
          aria-hidden="true"
        >
          {rightIcon}
        </span>
      )}
    </button>
  );
}
