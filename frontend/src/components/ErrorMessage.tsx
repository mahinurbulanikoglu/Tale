import { describeError } from '../api/client'

type ErrorMessageProps = {
  error: unknown
  onRetry?: () => void
}

function ErrorMessage({ error, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5"
    >
      <p>{describeError(error)}</p>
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
