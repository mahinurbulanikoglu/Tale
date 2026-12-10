import { Link } from 'react-router'

type BackLinkProps = {
  to: string
  label: string
}

/** Sayfanın üstündeki "← Library" gibi geri bağlantısı. */
function BackLink({ to, label }: BackLinkProps) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-sm py-2 font-semibold text-primary-hover hover:text-foreground"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 6l-6 6 6 6" />
      </svg>
      {label}
    </Link>
  )
}

export default BackLink
