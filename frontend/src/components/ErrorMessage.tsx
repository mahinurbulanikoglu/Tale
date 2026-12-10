import { ApiError, fallbackMessage } from '../api/client'

type ErrorMessageProps = {
  error: unknown
  /** Verilirse "Try again" düğmesi gösterilir. */
  onRetry?: () => void
}

// Hatayı kullanıcıya gösterilecek metne çevirir.
// Servis kapalıysa (503) veya sunucuya ulaşılamadıysa (0) her zaman kendi anlaşılır mesajımızı kullanırız.
function messageFor(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 503 || error.status === 0) return fallbackMessage(error.status)
    return error.errors.join(' ')
  }
  return fallbackMessage(500)
}

/** Veri çekilemediğinde gösterilen kutu. */
function ErrorMessage({ error, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5"
    >
      <p>{messageFor(error)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-11 rounded-full border border-primary-hover px-5 font-semibold text-primary-hover transition-colors hover:bg-primary-hover hover:text-primary-foreground"
        >
          Try again
        </button>
      )}
    </div>
  )
}

export default ErrorMessage
