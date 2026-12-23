import { useState } from 'react'
import { spineColorFor } from '../../lib/spine'

// Küçük boyutlarda başlıklı yer tutucu okunmuyor; kapak yoksa düz bir kitap sırtı gösterilir.
function SpineCover({ title, coverUrl, className }: { title: string; coverUrl: string | null; className: string }) {
  const [failed, setFailed] = useState(false)
  if (coverUrl && !failed) {
    return (
      <img
        src={coverUrl}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={`flex-none rounded-xs bg-surface/10 object-cover ${className}`}
      />
    )
  }
  return <div aria-hidden="true" className={`flex-none rounded-[2px_3px_3px_2px] shadow-spine ${spineColorFor(title)} ${className}`} />
}

export default SpineCover
