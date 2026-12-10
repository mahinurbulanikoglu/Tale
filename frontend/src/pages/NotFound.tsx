import { Link } from 'react-router'

function NotFound() {
  return (
    <div>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/library" className="mt-4 inline-block underline">
        Go to Library
      </Link>
    </div>
  )
}

export default NotFound
