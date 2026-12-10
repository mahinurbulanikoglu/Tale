import type { ReactNode } from 'react'

type AuthCardProps = {
  title: string
  subtitle: string
  children: ReactNode
  /** Kartın altındaki satır (ör. "New to Tale? Create an account"). */
  footer: ReactNode
}

/** Login ve Register'ın ortak çerçevesi: krem zeminde ortalanmış kart. */
function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="mx-auto max-w-md py-6 md:py-10">
      <div className="rounded-2xl border border-border bg-surface px-6 py-8 shadow-book sm:px-10">
        {/* İnce altın ayraç ve ortada küçük bir yıldız. */}
        <div aria-hidden="true" className="mb-5 flex items-center justify-center gap-3 text-primary">
          <span className="h-px w-10 bg-current" />
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l1.8 8.2L22 12l-8.2 1.8L12 22l-1.8-8.2L2 12l8.2-1.8z" />
          </svg>
          <span className="h-px w-10 bg-current" />
        </div>

        <h1 className="text-center text-3xl font-semibold md:text-4xl">{title}</h1>
        <p className="mt-2 mb-8 text-center">{subtitle}</p>

        {children}
      </div>

      <p className="mt-6 text-center">{footer}</p>
    </div>
  )
}

export default AuthCard
