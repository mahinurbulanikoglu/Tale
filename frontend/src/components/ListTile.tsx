import { BookCheck, BookHeart, BookMarked } from 'lucide-react'
import { Link } from 'react-router'
import type { BookList } from '../api/types'
import { spineColorAt } from '../lib/spine'

type ListTileProps = {
  list: BookList
  index: number
}

function listIcon(list: BookList) {
  if (!list.isDefault) return BookHeart
  return list.name.toLowerCase() === 'read' ? BookCheck : BookMarked
}

export function bookCountLabel(count: number) {
  return count === 1 ? '1 book' : `${count} books`
}

function ListTile({ list, index }: ListTileProps) {
  const Icon = listIcon(list)

  return (
    <Link
      to={`/my-books/${list.id}`}
      className="group flex h-44 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:shadow-book motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span
        aria-hidden="true"
        className={`flex size-11 items-center justify-center rounded-full text-surface ${spineColorAt(index)}`}
      >
        <Icon size={22} />
      </span>
      <span>
        <span className="line-clamp-2 font-serif text-xl leading-tight font-semibold text-foreground">
          {list.name}
        </span>
        <span className="mt-1 block text-sm">{bookCountLabel(list.bookCount)}</span>
      </span>
    </Link>
  )
}

export default ListTile
