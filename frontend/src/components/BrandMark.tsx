import { Link } from 'react-router'

type BrandMarkProps = {
  className?: string
  textClassName?: string
}

export function MoonIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="flex-none text-shelf"
    >
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </svg>
  )
}

function BrandMark({ className = '', textClassName = 'text-2xl' }: BrandMarkProps) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`}>
      <MoonIcon />
      <span className={`font-serif font-semibold ${textClassName}`}>Tale</span>
    </Link>
  )
}

export default BrandMark
