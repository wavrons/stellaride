import type { ReactNode } from 'react';
import './IconButton.css';

interface IconButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  ariaLabel: string;
}

export function IconButton({
  children,
  onClick,
  variant = 'default',
  size = 'md',
  disabled = false,
  type = 'button',
  className = '',
  ariaLabel,
}: IconButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`icon-btn icon-btn-${variant} icon-btn-${size} ${className}`}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}
