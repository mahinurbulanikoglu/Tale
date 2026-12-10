import { useCategories } from '../hooks/useLibrary'

// GEÇİCİ: 3a'da API istemcisini doğrulamak için. 3b'de gerçek tasarımla değişecek.
function Library() {
  const { data: categories, isPending, isError, error, refetch } = useCategories()

  return (
    <div>
      <h1 className="text-3xl font-semibold">Library</h1>

      {isPending && <p className="mt-4">Loading categories…</p>}

      {isError && (
        <div className="mt-4">
          <p>{error.message}</p>
          <button onClick={() => refetch()} className="mt-2 underline">
            Try again
          </button>
        </div>
      )}

      {categories && (
        <ul className="mt-4 list-disc pl-6">
          {categories.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default Library
