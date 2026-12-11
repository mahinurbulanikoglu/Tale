import CreateListTile from '../components/CreateListTile'
import ErrorMessage from '../components/ErrorMessage'
import ListTile from '../components/ListTile'
import { useAuth } from '../auth/useAuth'
import { useLists } from '../hooks/useLists'

const GRID = 'grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4'

function MyBooks() {
  const { user } = useAuth()
  const { data: lists, isPending, error, refetch } = useLists()

  return (
    <div className="pt-6">
      <title>My Books · Tale</title>
      <h1 className="text-4xl leading-tight font-semibold md:text-5xl">My Books</h1>
      <p className="mt-2.5 mb-8 text-lg">
        {user ? `Welcome back, ${user.userName}. ` : ''}Your shelves, your stories.
      </p>

      {isPending ? (
        <div className={GRID} aria-busy="true" aria-label="Loading lists">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-border motion-reduce:animate-none" />
          ))}
        </div>
      ) : error ? (
        <ErrorMessage error={error} onRetry={() => refetch()} />
      ) : (
        <ul className={GRID}>
          {lists.map((list, index) => (
            <li key={list.id}>
              <ListTile list={list} index={index} />
            </li>
          ))}
          <li>
            <CreateListTile />
          </li>
        </ul>
      )}
    </div>
  )
}

export default MyBooks
