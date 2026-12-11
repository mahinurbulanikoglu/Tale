import { useState, type FormEvent } from 'react'
import { Pencil, Trash2, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, describeError } from '../api/client'
import type { BookListDetail } from '../api/types'
import BackLink from '../components/BackLink'
import BookCard from '../components/BookCard'
import Button from '../components/Button'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Input from '../components/Input'
import Modal from '../components/Modal'
import { useDeleteList, useList, useRemoveBookFromList, useRenameList } from '../hooks/useLists'
import { bookCountLabel } from '../lib/format'

function ListDetail() {
  const id = Number(useParams().id)
  const { data: list, isPending, error, refetch } = useList(id)

  return (
    <div>
      <BackLink to="/my-books" label="My Books" />
      <div className="mt-4">
        {isPending ? (
          <div className="h-12 w-64 animate-pulse rounded-sm bg-border motion-reduce:animate-none" />
        ) : error instanceof ApiError && error.status === 404 ? (
          <div>
            <EmptyState message="We couldn't find this list." />
            <Link to="/my-books" className="font-semibold text-primary-hover underline hover:text-foreground">
              Back to My Books
            </Link>
          </div>
        ) : error || !list ? (
          <ErrorMessage error={error} onRetry={() => refetch()} />
        ) : (
          <ListView list={list} />
        )}
      </div>
    </div>
  )
}

function ListView({ list }: { list: BookListDetail }) {
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null)
  const removeBook = useRemoveBookFromList()

  return (
    <>
      <title>{`${list.name} · Tale`}</title>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl leading-tight font-semibold md:text-5xl">{list.name}</h1>
          <p className="mt-2 text-lg">{bookCountLabel(list.books.length)}</p>
        </div>
        {!list.isDefault && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setDialog('rename')} className="h-11 px-5">
              <Pencil size={18} aria-hidden="true" />
              Rename
            </Button>
            <Button variant="secondary" onClick={() => setDialog('delete')} className="h-11 px-5">
              <Trash2 size={18} aria-hidden="true" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {removeBook.error && (
        <div className="mb-6">
          <ErrorMessage error={removeBook.error} />
        </div>
      )}

      {list.books.length === 0 ? (
        <div>
          <EmptyState message="This shelf is still empty." hint="Find a book in the Library and add it here." />
          <Link to="/library" className="font-semibold text-primary-hover underline hover:text-foreground">
            Browse the Library
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-5 gap-y-8">
          {list.books.map((book) => {
            const removing = removeBook.isPending && removeBook.variables?.bookId === book.id
            return (
              <li key={book.id} className={removing ? 'opacity-50' : undefined}>
                <BookCard book={book} />
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => removeBook.mutate({ listId: list.id, bookId: book.id })}
                  aria-label={`Remove ${book.title} from ${list.name}`}
                  className="mt-2 inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-primary-hover hover:text-danger disabled:cursor-wait"
                >
                  <X size={16} aria-hidden="true" />
                  {removing ? 'Removing…' : 'Remove'}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <Modal open={dialog === 'rename'} onClose={() => setDialog(null)} title="Rename list">
        <RenameForm list={list} onDone={() => setDialog(null)} />
      </Modal>
      <Modal open={dialog === 'delete'} onClose={() => setDialog(null)} title="Delete list?">
        <DeleteConfirm list={list} onCancel={() => setDialog(null)} />
      </Modal>
    </>
  )
}

function RenameForm({ list, onDone }: { list: BookListDetail; onDone: () => void }) {
  const [name, setName] = useState(list.name)
  const [error, setError] = useState<string>()
  const renameList = useRenameList()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Please give your list a name.')
      return
    }
    if (trimmed === list.name) {
      onDone()
      return
    }
    renameList.mutate({ id: list.id, name: trimmed }, { onSuccess: onDone })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Input
        label="List name"
        autoFocus
        maxLength={100}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setError(undefined)
        }}
        error={error ?? (renameList.error ? describeError(renameList.error) : undefined)}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={renameList.isPending}>
          Save
        </Button>
      </div>
    </form>
  )
}

function DeleteConfirm({ list, onCancel }: { list: BookListDetail; onCancel: () => void }) {
  const navigate = useNavigate()
  const deleteList = useDeleteList()

  return (
    <div className="space-y-5">
      <p>
        “<span className="font-semibold text-foreground">{list.name}</span>” and its{' '}
        {bookCountLabel(list.books.length)} will be removed from your shelves. This can't be undone.
      </p>
      {deleteList.error && <ErrorMessage error={deleteList.error} />}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <button
          type="button"
          disabled={deleteList.isPending}
          onClick={() => deleteList.mutate(list.id, { onSuccess: () => navigate('/my-books', { replace: true }) })}
          className="inline-flex h-12 items-center rounded-full bg-danger px-7 font-bold text-surface hover:bg-foreground disabled:opacity-60"
        >
          {deleteList.isPending ? 'Deleting…' : 'Delete list'}
        </button>
      </div>
    </div>
  )
}

export default ListDetail
