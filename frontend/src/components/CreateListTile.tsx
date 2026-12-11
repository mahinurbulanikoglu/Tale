import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { describeError } from '../api/client'
import { useCreateList } from '../hooks/useLists'
import Button from './Button'
import Input from './Input'

const MAX_NAME_LENGTH = 100

function CreateListTile() {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const createList = useCreateList()

  function close() {
    setEditing(false)
    setName('')
    setError(undefined)
    createList.reset()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Please give your list a name.')
      return
    }
    createList.mutate(trimmed, { onSuccess: close })
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex h-44 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-shelf text-foreground transition-colors hover:border-primary hover:bg-surface"
      >
        <span className="flex size-11 items-center justify-center rounded-full border border-shelf">
          <Plus size={22} aria-hidden="true" />
        </span>
        <span className="font-serif text-xl font-semibold">Create a list</span>
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex min-h-44 flex-col justify-between gap-3 rounded-2xl border border-primary bg-surface p-4"
    >
      <Input
        label="List name"
        autoFocus
        maxLength={MAX_NAME_LENGTH}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setError(undefined)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
        error={error ?? (createList.error ? describeError(createList.error) : undefined)}
      />
      <div className="flex gap-2">
        <Button type="submit" isLoading={createList.isPending} className="h-11 flex-1 px-4">
          Create
        </Button>
        <Button type="button" variant="secondary" onClick={close} className="h-11 px-4">
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default CreateListTile
