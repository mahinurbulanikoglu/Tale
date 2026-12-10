import type { ComponentProps } from 'react'
import { LoaderCircle } from 'lucide-react'

type ButtonProps = ComponentProps<'button'> & {
  /** primary: altın dolu düğme. secondary: çerçeveli düğme. */
  variant?: 'primary' | 'secondary'
  /** true ise düğme pasifleşir ve dönen bir ikon gösterir. */
  isLoading?: boolean
}

// Altın zemin üzerindeki yazı ancak büyük ve kalınken yeterli kontrast verir (bkz. DESIGN.md),
// bu yüzden primary her zaman text-lg font-bold.
const VARIANTS = {
  primary: 'bg-primary text-lg font-bold text-primary-foreground hover:bg-primary-hover disabled:hover:bg-primary',
  secondary:
    'border border-primary-hover font-semibold text-primary-hover hover:bg-primary-hover hover:text-primary-foreground',
}

/** Ortak düğme. Yeni formlar ve ekranlar bunu kullanır. */
function Button({ variant = 'primary', isLoading = false, disabled, className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {isLoading && <LoaderCircle size={20} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
      {children}
    </button>
  )
}

export default Button
