import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useTimer } from './useTimer'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'requestAnimationFrame', 'setTimeout'] })
})

afterEach(() => {
  vi.useRealTimers()
})

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

describe('useTimer', () => {
  test('starts paused at zero', () => {
    const { result } = renderHook(() => useTimer())
    expect(result.current.elapsed).toBe(0)
    expect(result.current.running).toBe(false)
  })

  test('counts up while running', () => {
    const { result } = renderHook(() => useTimer())

    act(() => result.current.toggle())
    advance(2000)

    expect(result.current.running).toBe(true)
    expect(result.current.elapsed).toBeCloseTo(2, 1)
  })

  test('freezes the elapsed time on pause', () => {
    const { result } = renderHook(() => useTimer())

    act(() => result.current.toggle())
    advance(2000)
    act(() => result.current.toggle())
    const paused = result.current.elapsed
    advance(3000)

    expect(result.current.running).toBe(false)
    expect(result.current.elapsed).toBe(paused)
  })

  test('resumes from where it was paused', () => {
    const { result } = renderHook(() => useTimer())

    act(() => result.current.toggle())
    advance(2000)
    act(() => result.current.toggle())
    act(() => result.current.toggle())
    advance(1000)

    expect(result.current.elapsed).toBeCloseTo(3, 1)
  })

  test('jumps forward and backward without drifting', () => {
    const { result } = renderHook(() => useTimer())

    act(() => result.current.toggle())
    advance(10_000)
    act(() => result.current.jump(-5))
    expect(result.current.elapsed).toBeCloseTo(5, 1)

    advance(1000)
    expect(result.current.elapsed).toBeCloseTo(6, 1)
  })

  test('never seeks below zero', () => {
    const { result } = renderHook(() => useTimer())
    act(() => result.current.jump(-30))
    expect(result.current.elapsed).toBe(0)
  })

  test('seekTo moves to an absolute time', () => {
    const { result } = renderHook(() => useTimer())
    act(() => result.current.seekTo(42.5))
    expect(result.current.elapsed).toBe(42.5)
  })

  test('reset stops the clock and returns to zero', () => {
    const { result } = renderHook(() => useTimer())

    act(() => result.current.toggle())
    advance(5000)
    act(() => result.current.reset())

    expect(result.current.elapsed).toBe(0)
    expect(result.current.running).toBe(false)

    advance(2000)
    expect(result.current.elapsed).toBe(0)
  })
})
