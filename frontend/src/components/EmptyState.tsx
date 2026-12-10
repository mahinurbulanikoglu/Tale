type EmptyStateProps = {
  message: string
  /** İsteğe bağlı ikinci satır (ör. ne yapılabileceğine dair ipucu). */
  hint?: string
}

/** Gösterilecek veri yokken: küçük tarçın rengi yıldız ve mesaj. */
function EmptyState({ message, hint }: EmptyStateProps) {
  return (
    <div className="flex items-start gap-3 py-8">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className="mt-1 flex-none fill-accent">
        <path d="M12 2l1.8 8.2L22 12l-8.2 1.8L12 22l-1.8-8.2L2 12l8.2-1.8z" />
      </svg>
      <div>
        <p className="text-foreground">{message}</p>
        {hint && <p className="mt-1 text-sm">{hint}</p>}
      </div>
    </div>
  )
}

export default EmptyState
