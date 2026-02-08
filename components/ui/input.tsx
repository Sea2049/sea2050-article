'use client'

import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, id, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-sm font-medium mb-1 text-[var(--foreground)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`w-full px-3 py-2 rounded-lg border transition-colors
            bg-[var(--background)] text-[var(--foreground)]
            border-[var(--border)] 
            focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent
            placeholder:text-[var(--muted)]
            disabled:opacity-50 disabled:cursor-not-allowed
            ${error ? 'border-[var(--danger)] focus:ring-[var(--danger)]' : ''}
            ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-sm text-[var(--danger)]">{error}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
