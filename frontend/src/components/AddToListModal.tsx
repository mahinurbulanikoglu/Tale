import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { describeError } from '../api/client'
import { useAddBookToList, useLists } from '../hooks/useLists'
import { bookCountLabel } from '../lib/format'
import ErrorMessage from './ErrorMessage'
import Modal from './Modal'

type AddToListModalProps = {
  open: boolean
  onClose: () => void
  externalId: string
  bookTitle: string
}

function AddToListModal({ open, onClose, externalId, bookTitle }: AddToListModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Add to a list">
      <ListPicker externalId={externalId} bookTitle={bookTitle} />
    </Modal>
  )
}

function ListPicker({ externalId, bookTitle }: { externalId: string; bookTitle: string }) {
  const { data: lists, isPending, error, refetch } = useLists()
  const addBook = useAddBookToList()
  const [addedTo, setAddedTo] = useState<number[]>([])
  const [failed, setFailed] = useState<{ listId: number; message: string } | null>(null)

  function add(listId: number) {
    setFailed(null)
    addBook.mutate(
      { listId, externalId },
      {
        onSuccess: () => setAddedTo((ids) => [...ids, listId]),
        onError: (err) => setFailed({ listId, message: describeError(err) }),
      },
    )
  }

  return (
    <div>
      <p className="mb-4">
        Choose a shelf for <span className="font-semibold text-foreground">{bookTitle}</span>.
      </p>

      {isPending ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading lists">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-border motion-reduce:animate-none" />
          ))}
        </div>
      ) : error ? (
        <ErrorMessage error={error} onRetry={() => refetch()} />
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {lists.map((list) => {
            const added = addedTo.includes(list.id)
            const adding = addBook.isPending && addBook.variables?.listId === list.id
            return (
              <li key={list.id}>
                <button
                  type="button"
                  disabled={added || adding}
                  onClick={() => add(list.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 text-left hover:border-primary disabled:cursor-default disabled:hover:border-border"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-foreground">{list.name}</span>
                    <span className="text-sm">{bookCountLabel(list.bookCount)}</span>
                  </span>
                  {added ? (
                    <span className="inline-flex flex-none items-center gap-1 text-sm font-semibold text-ocean">
                      <Check size={18} aria-hidden="true" />
                      Added
                    </span>
                  ) : (
                    <span className="inline-flex flex-none items-center gap-1 text-sm font-semibold text-primary-hover">
                      <Plus size={18} aria-hidden="true" />
                      {adding ? 'Adding…' : 'Add'}
                    </span>
                  )}
                </button>
                {failed?.listId === list.id && (
                  <p role="alert" className="mt-1.5 ml-1 text-sm font-semibold text-danger">
                    {failed.message}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Link
        to="/my-books"
        className="mt-5 inline-block font-semibold text-primary-hover underline hover:text-foreground"
      >
        Manage your lists
      </Link>
    </div>
  )
}

export default AddToListModal
