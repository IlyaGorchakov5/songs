import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { useWakeLock } from './useWakeLock'

type FakeSentinel = { release: ReturnType<typeof vi.fn> }

function installWakeLock(request: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'wakeLock', {
    value: { request },
    configurable: true,
    writable: true
  })
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock')
  vi.restoreAllMocks()
})

describe('useWakeLock', () => {
  test('does nothing when the browser has no Wake Lock API', () => {
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
  })

  test('requests the lock while active', async () => {
    const sentinel: FakeSentinel = { release: vi.fn().mockResolvedValue(undefined) }
    const request = vi.fn().mockResolvedValue(sentinel)
    installWakeLock(request)

    const { unmount } = renderHook(() => useWakeLock(true))
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))

    unmount()
    await vi.waitFor(() => expect(sentinel.release).toHaveBeenCalled())
  })

  test('does not request the lock while paused', () => {
    const request = vi.fn()
    installWakeLock(request)

    renderHook(() => useWakeLock(false))
    expect(request).not.toHaveBeenCalled()
  })

  test('survives a refused request', async () => {
    const request = vi.fn().mockRejectedValue(new Error('denied'))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    installWakeLock(request)

    renderHook(() => useWakeLock(true))
    await vi.waitFor(() => expect(warn).toHaveBeenCalled())
  })
})
