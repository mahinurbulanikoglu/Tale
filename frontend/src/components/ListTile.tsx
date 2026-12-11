import { BookCheck, BookHeart, BookMarked } from 'lucide-react'
import { Link } from 'react-router'
import type { BookList } from '../api/types'
import { bookCountLabel } from '../lib/format'
import { spineColorAt } from '../lib/spine'

type ListTileProps = {
  list: BookList
  index: number
}

function ListIcon({ list }: { list: BookList }) {
  if (!list.isDefault) return <BookHeart size={22} />
  return list.name.toLowerCase() === 'read' ? <BookCheck size={22} /> : <BookMarked size={22} />
}

function ListTile({ list, index }: ListTileProps) {
  return (
    <Link
      to={`/my-books/${list.id}`}
      className="group flex h-44 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:shadow-book motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span
        aria-hidden="true"
        className={`flex size-11 items-center justify-center rounded-full text-surface ${spineColorAt(index)}`}
      >
        <ListIcon list={list} />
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
