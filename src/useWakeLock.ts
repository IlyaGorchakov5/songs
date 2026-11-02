import { useEffect, useRef } from 'react'

// Keeps the iPhone screen awake while the timer runs. Unsupported browsers
// and a refused request are both fine — the app just behaves as before.
export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    if (!active) return
    if (!('wakeLock' in navigator)) return

    let cancelled = false

    const request = async () => {
      if (sentinelRef.current) return
      try {
        sentinelRef.current = await navigator.wakeLock.request('screen')
        if (cancelled) {
          void sentinelRef.current.release()
          sentinelRef.current = null
        }
      } catch (error) {
        console.warn('vocal-cue: wake lock refused', error)
      }
    }

    // iOS drops the lock whenever the tab is hidden, so re-take it on return.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      const sentinel = sentinelRef.current
      sentinelRef.current = null
      if (sentinel) void sentinel.release().catch(() => undefined)
    }
  }, [active])
}
