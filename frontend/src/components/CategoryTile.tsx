import { Link } from 'react-router'
import { spineColorAt } from '../lib/spine'

type CategoryTileProps = {
  name: string
  index: number
}

function CategoryTile({ name, index }: CategoryTileProps) {
  return (
    <Link
      to={`/library/category/${encodeURIComponent(name)}`}
      className={`flex h-23 w-39 rounded-md p-1.5 shadow-book transition duration-150 hover:-translate-y-0.5 hover:shadow-book-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${spineColorAt(index)}`}
    >
      <span className="flex flex-1 items-center justify-center rounded-xs border border-surface/40 px-2 text-center font-serif text-[17px] leading-tight text-surface">
        {name}
      </span>
    </Link>
  )
}

export default CategoryTile
