import { useEffect, useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Rows4,
  Pause,
  Play,
  RotateCcw
} from 'lucide-react'
import type { Calibration, Cue, LibrarySong } from '../types'
import { cuePlaybackTime, findActiveCueIndex, syncCueHere } from '../timing'
import { useTimer } from '../useTimer'
import { useProfiles } from '../useProfiles'
import { useWakeLock } from '../useWakeLock'
import { useSafePress, useStageGestures } from '../useGestures'
// Hidden for now: the backing-track picker and the calibration panel.
// import ProfileBar from '../components/ProfileBar'
// import CalibrationPanel from '../components/CalibrationPanel'

const JUMP_SECONDS = 5
const SYNC_FLASH_MS = 900
// A mis-tapped SYNC overwrites the calibration silently, so every SYNC
// leaves one step of undo on screen for this long.
const UNDO_WINDOW_MS = 5000
// Land just inside the cue so floating point never leaves us on the one before.
const SEEK_NUDGE = 0.01

// What the singer sees without opening the calibration panel.
function formatCalibration({ offset, speed }: Calibration) {
  const shift = `сдвиг ${offset >= 0 ? '+' : ''}${offset.toFixed(2)} s`
  return speed === 1 ? shift : `${shift} · темп ${(speed * 100).toFixed(1)}%`
}

function formatTime(seconds: number) {
  const safe = Math.max(0, seconds)
  const minutes = Math.floor(safe / 60)
  const rest = Math.floor(safe % 60)
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

type Props = {
  song: LibrarySong
  onBack: () => void
  onPages?: () => void
}

export default function PerformScreen({ song, onBack, onPages }: Props) {
  const profiles = useProfiles(song.id, song.sourceUrl)
  const timer = useTimer()

  const [syncFlash, setSyncFlash] = useState(false)
  const [flashToken, setFlashToken] = useState(0)
  const [undoPoint, setUndoPoint] = useState<Calibration | null>(null)

  useWakeLock(timer.running)

  // Token instead of a boolean, so a second SYNC restarts the flash.
  useEffect(() => {
    if (!flashToken) return
    setSyncFlash(true)
    const id = window.setTimeout(() => setSyncFlash(false), SYNC_FLASH_MS)
    return () => window.clearTimeout(id)
  }, [flashToken])

  useEffect(() => {
    if (!undoPoint) return
    const id = window.setTimeout(() => setUndoPoint(null), UNDO_WINDOW_MS)
    return () => window.clearTimeout(id)
  }, [undoPoint])

  const calibration = profiles.active
  const activeIndex = findActiveCueIndex(song.cues, timer.elapsed, calibration)
  const activeCue = activeIndex >= 0 ? song.cues[activeIndex] : undefined
  const nextCue = activeIndex >= 0 ? song.cues[activeIndex + 1] : undefined

  const progress = useMemo(() => {
    if (!song.duration) return 0
    return Math.min(100, (timer.elapsed / song.duration) * 100)
  }, [song.duration, timer.elapsed])

  function stepCue(delta: number) {
    if (!song.cues.length) return
    const target = Math.min(
      song.cues.length - 1,
      Math.max(0, (activeIndex < 0 ? 0 : activeIndex) + delta)
    )
    timer.seekTo(cuePlaybackTime(song.cues[target].start, calibration) + SEEK_NUDGE)
  }

  function applyOffsetOnlySync(cue: Cue, at: number) {
    profiles.updateActive((profile) => syncCueHere(cue, at, profile))
  }

  function rememberUndoPoint() {
    setUndoPoint({ offset: calibration.offset, speed: calibration.speed })
  }

  function undoSync() {
    if (!undoPoint) return
    profiles.updateActive(() => ({ offset: undoPoint.offset, speed: undoPoint.speed }))
    setUndoPoint(null)
  }

  function handleSync() {
    if (!activeCue) return
    rememberUndoPoint()
    applyOffsetOnlySync(activeCue, timer.elapsed)
    setFlashToken((token) => token + 1)
  }

  // Play is pressed on the first sung word of the backing track, not at its
  // start. So starting a stopped clock from zero also syncs the first line to
  // that very moment — one button instead of Play and SYNC pressed together.
  function startOrToggle() {
    const first = song.cues[0]
    if (!timer.running && timer.elapsed === 0 && first) {
      rememberUndoPoint()
      applyOffsetOnlySync(first, 0)
      setFlashToken((token) => token + 1)
    }
    timer.toggle()
  }

  const stageHandlers = useStageGestures({
    onSwipeLeft: () => stepCue(1),
    onSwipeRight: () => stepCue(-1),
    onDoubleTap: startOrToggle
  })
  const syncHandlers = useSafePress(handleSync)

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

        {/* Hidden for now: opens the calibration panel.
        <button
          className="icon-button"
          aria-label="Калибровка"
          aria-pressed={settingsOpen}
          onClick={() => setSettingsOpen((value) => !value)}
        >
          <Settings2 size={22} />
        </button> */}
        {onPages ? (
          <button className="icon-button" aria-label="По куплетам" onClick={onPages}>
            <Rows4 size={22} />
          </button>
        ) : (
          <div className="topbar-spacer" />
        )}
      </header>

      {/* Hidden for now: which backing track we sing to today.
      <ProfileBar api={profiles} /> */}

      <section className={`cue-stage${syncFlash ? ' flash' : ''}`} {...stageHandlers}>
        <div className="cue-text">
          <span className={`cue-mark${activeCue ? '' : ' idle'}`}>
            {activeCue?.text ?? 'Нажмите Play'}
          </span>
        </div>

        <div className="next-cue">{nextCue?.text ?? ''}</div>
      </section>

      <section className="timeline">
        <div className="time-row">
          <span>{formatTime(timer.elapsed)}</span>
          <span className="calibration-readout">{formatCalibration(calibration)}</span>
          <span>{song.duration ? formatTime(song.duration) : ''}</span>
        </div>

        <div className="progress">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </section>

      <section className="primary-controls">
        <button
          className="round-button secondary"
          aria-label="Назад 5 секунд"
          onClick={() => timer.jump(-JUMP_SECONDS)}
        >
          <ChevronLeft size={30} />
        </button>

        <button
          className="round-button play"
          aria-label={timer.running ? 'Пауза' : 'Play'}
          onClick={startOrToggle}
        >
          {timer.running ? <Pause size={36} /> : <Play size={36} fill="currentColor" />}
        </button>

        <button
          className="round-button secondary"
          aria-label="Вперёд 5 секунд"
          onClick={() => timer.jump(JUMP_SECONDS)}
        >
          <ChevronRight size={30} />
        </button>
      </section>

      {undoPoint && (
        <button className="undo-sync" onClick={undoSync}>
          <RotateCcw size={16} />
          Вернуть как было
        </button>
      )}

      <button className={`sync-button${syncFlash ? ' flash' : ''}`} {...syncHandlers}>
        {syncFlash ? 'SYNCED' : 'SYNC CURRENT LINE'}
      </button>

      <footer className="hint">
        Нажмите Play на первом спетом слове — текст встанет по нему сам. Свайп — соседняя
        строка, двойной тап по тексту — пауза.
      </footer>
    </main>
  )
}
