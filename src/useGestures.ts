import { useCallback, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

const SWIPE_MIN_DISTANCE = 60
const SWIPE_DIRECTION_RATIO = 1.5
const SWIPE_MAX_DURATION = 500

const TAP_MAX_MOVE = 10
const DOUBLE_TAP_WINDOW = 300

const PRESS_MAX_DURATION = 600
const PRESS_MAX_MOVE = 12
const PRESS_COOLDOWN = 400

export type PointerHandlers = {
  onPointerDown: (event: ReactPointerEvent) => void
  onPointerUp: (event: ReactPointerEvent) => void
  onPointerCancel: () => void
}

// performance.now() starts near zero, so a plain 0 would read as
// "a tap just happened" during the first moments on screen.
const NEVER = Number.NEGATIVE_INFINITY

type Start = { x: number; y: number; at: number }

type StageGestures = {
  onSwipeLeft: () => void
  onSwipeRight: () => void
  onDoubleTap: () => void
}

// Swipe left/right steps a cue, a double tap toggles playback.
// A single tap does nothing on purpose — an elbow must not stop the song.
export function useStageGestures({
  onSwipeLeft,
  onSwipeRight,
  onDoubleTap
}: StageGestures): PointerHandlers {
  const startRef = useRef<Start | null>(null)
  const lastTapAtRef = useRef(NEVER)

  const onPointerDown = useCallback((event: ReactPointerEvent) => {
    startRef.current = { x: event.clientX, y: event.clientY, at: performance.now() }
  }, [])

  const onPointerCancel = useCallback(() => {
    startRef.current = null
  }, [])

  const onPointerUp = useCallback(
    (event: ReactPointerEvent) => {
      const start = startRef.current
      startRef.current = null
      if (!start) return

      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      const duration = performance.now() - start.at

      const isSwipe =
        Math.abs(dx) >= SWIPE_MIN_DISTANCE &&
        Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO &&
        duration <= SWIPE_MAX_DURATION

      if (isSwipe) {
        lastTapAtRef.current = NEVER
        if (dx < 0) onSwipeLeft()
        else onSwipeRight()
        return
      }

      const isTap = Math.abs(dx) <= TAP_MAX_MOVE && Math.abs(dy) <= TAP_MAX_MOVE
      if (!isTap) return

      const now = performance.now()
      if (now - lastTapAtRef.current <= DOUBLE_TAP_WINDOW) {
        lastTapAtRef.current = NEVER
        onDoubleTap()
        return
      }
      lastTapAtRef.current = now
    },
    [onSwipeLeft, onSwipeRight, onDoubleTap]
  )

  return { onPointerDown, onPointerUp, onPointerCancel }
}

// SYNC must not fire from a long press or a finger that slid across the
// button, and must not fire twice from one nervous tap.
export function useSafePress(onPress: () => void): PointerHandlers {
  const startRef = useRef<Start | null>(null)
  const lastFiredAtRef = useRef(NEVER)

  const onPointerDown = useCallback((event: ReactPointerEvent) => {
    startRef.current = { x: event.clientX, y: event.clientY, at: performance.now() }
  }, [])

  const onPointerCancel = useCallback(() => {
    startRef.current = null
  }, [])

  const onPointerUp = useCallback(
    (event: ReactPointerEvent) => {
      const start = startRef.current
      startRef.current = null
      if (!start) return

      const now = performance.now()
      if (now - start.at > PRESS_MAX_DURATION) return
      if (Math.abs(event.clientX - start.x) > PRESS_MAX_MOVE) return
      if (Math.abs(event.clientY - start.y) > PRESS_MAX_MOVE) return
      if (now - lastFiredAtRef.current < PRESS_COOLDOWN) return

      lastFiredAtRef.current = now
      onPress()
    },
    [onPress]
  )

  return { onPointerDown, onPointerUp, onPointerCancel }
}
