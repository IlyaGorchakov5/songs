import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RectangleHorizontal,
  Rows4
} from 'lucide-react'
import type { LibrarySong } from '../types'
import { paginate } from '../pages'
import { useWakeLock } from '../useWakeLock'
import { useStageGestures } from '../useGestures'

type Props = {
  song: LibrarySong
  onBack: () => void
  onSwitchMode: () => void
  // One big line at a time: the teleprompter look for songs without a clock.
  singleLine?: boolean
}

// Reading view turned by hand, no clock: a stanza-sized page (2–4 lines),
// or a single line when `singleLine` is set.
export default function PagesScreen({ song, onBack, onSwitchMode, singleLine }: Props) {
  const [page, setPage] = useState(0)
  const pages = useMemo(
    () => (singleLine ? song.cues.map((cue) => [cue]) : paginate(song.cues)),
    [song.cues, singleLine]
  )
  const total = Math.max(1, pages.length)
  const lines = pages[Math.min(page, total - 1)] ?? []

  useWakeLock(true)

  function turn(delta: number) {
    setPage((current) => Math.min(total - 1, Math.max(0, current + delta)))
  }

  const stageHandlers = useStageGestures({
    onSwipeLeft: () => turn(1),
    onSwipeRight: () => turn(-1),
    onDoubleTap: () => {}
  })

  return (
    <main className="app">
      <header className="topbar">
        <button className="icon-button" aria-label="Назад в библиотеку" onClick={onBack}>
          <ArrowLeft size={22} />
        </button>

        <div className="topbar-title">
          <div className="song-title">{song.title}</div>
          <div className="source-label">{song.artist}</div>
        </div>

        {singleLine ? (
          <button className="icon-button" aria-label="По куплетам" onClick={onSwitchMode}>
            <Rows4 size={22} />
          </button>
        ) : (
          <button
            className="icon-button"
            aria-label="По одной строке"
            onClick={onSwitchMode}
          >
            <RectangleHorizontal size={22} />
          </button>
        )}
      </header>

      {singleLine ? (
        <section className="cue-stage" {...stageHandlers}>
          <div className="cue-text">
            <span className="cue-mark">{lines[0]?.text ?? ''}</span>
          </div>
          <div className="next-cue">{pages[page + 1]?.[0]?.text ?? ''}</div>
        </section>
      ) : (
        <section className="page-stage" {...stageHandlers}>
          {lines.map((cue, index) => (
            <p className="page-line" key={`${page}-${index}`}>
              {cue.text}
            </p>
          ))}
        </section>
      )}

      <div className="page-counter">
        {page + 1} / {total}
      </div>

      <section className="page-controls">
        <button
          className="page-button"
          aria-label="Предыдущие строки"
          disabled={page === 0}
          onClick={() => turn(-1)}
        >
          <ChevronLeft size={40} />
        </button>
        <button
          className="page-button next"
          aria-label="Следующие строки"
          disabled={page >= total - 1}
          onClick={() => turn(1)}
        >
          <ChevronRight size={40} />
        </button>
      </section>
    </main>
  )
}
