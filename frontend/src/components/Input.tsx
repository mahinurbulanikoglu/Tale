import { useId, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// ComponentProps<'input'>: normal bir <input>'un aldığı tüm özellikler (type, value, onChange...).
type InputProps = ComponentProps<'input'> & {
  label: string
  /** Alanın altında kırmızı hata mesajı. */
  error?: string
  /** Alanın altında yardımcı açıklama (ör. şifre kuralları). */
  hint?: string
}

/** Etiketli metin alanı. type="password" ise göster/gizle (göz) düğmesi ekler. */
function Input({ label, error, hint, type = 'text', id, className = '', ...rest }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

  const isPassword = type === 'password'
  const [showPassword, setShowPassword] = useState(false)

  // Ekran okuyucu alanı okurken ipucunu ve hatayı da okusun.
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block font-semibold text-foreground">
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type={isPassword && showPassword ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-12 w-full rounded-xl border bg-surface px-4 text-lg text-foreground placeholder:text-muted/70 ${
            error ? 'border-danger' : 'border-border'
          } ${isPassword ? 'pr-12' : ''}`}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted hover:text-foreground"
          >
            {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        )}
      </div>

      {hint && (
        <p id={hintId} className="mt-1.5 text-sm">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default Input
