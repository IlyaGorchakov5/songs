import { useCallback, useEffect, useRef, useState } from 'react'

export type Timer = {
  elapsed: number
  running: boolean
  toggle: () => void
  reset: () => void
  jump: (seconds: number) => void
  seekTo: (seconds: number) => void
}

// Elapsed time lives in three places on purpose:
//   elapsed        — state, only for rendering;
//   baseElapsedRef — elapsed at the last pause or seek;
//   startedAtRef   — performance.now() at resume, null while paused.
// Every seek path must update all three, otherwise the clock drifts.
export function useTimer(): Timer {
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)

  const baseElapsedRef = useRef(0)
  const startedAtRef = useRef<number | null>(null)

  const readElapsed = useCallback(() => {
    if (startedAtRef.current === null) return baseElapsedRef.current
    return baseElapsedRef.current + (performance.now() - startedAtRef.current) / 1000
  }, [])

  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      if (startedAtRef.current !== null) setElapsed(readElapsed())
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [readElapsed])

  const seekTo = useCallback((seconds: number) => {
    const next = Math.max(0, seconds)
    baseElapsedRef.current = next
    if (startedAtRef.current !== null) startedAtRef.current = performance.now()
    setElapsed(next)
  }, [])

  const jump = useCallback(
    (seconds: number) => seekTo(readElapsed() + seconds),
    [readElapsed, seekTo]
  )

  const toggle = useCallback(() => {
    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now()
      setRunning(true)
      return
    }
    baseElapsedRef.current = readElapsed()
    startedAtRef.current = null
    setElapsed(baseElapsedRef.current)
    setRunning(false)
  }, [readElapsed])

  const reset = useCallback(() => {
    baseElapsedRef.current = 0
    startedAtRef.current = null
    setElapsed(0)
    setRunning(false)
  }, [])

  return { elapsed, running, toggle, reset, jump, seekTo }
}
