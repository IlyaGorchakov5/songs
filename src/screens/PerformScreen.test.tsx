import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import PerformScreen from './PerformScreen'
import type { CalibrationProfile, LibrarySong } from '../types'

const song: LibrarySong = {
  id: 'test-song',
  title: 'Тест',
  artist: 'Никто',
  duration: 120,
  origin: 'user',
  cues: [
    { start: 10, text: 'Первая' },
    { start: 40, text: 'Вторая' },
    { start: 70, text: 'Третья' }
  ]
}

// A controllable clock: the gesture guards measure press duration and the
// cooldown between taps with performance.now().
let now = 0

beforeEach(() => {
  now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})

function renderScreen() {
  const onBack = vi.fn()
  const { container } = render(<PerformScreen song={song} onBack={onBack} />)
  return { onBack, container }
}

function pointer(element: Element, type: 'pointerdown' | 'pointerup', x = 0, y = 0) {
  fireEvent(element, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))
}

function tap(element: Element, x = 0, y = 0) {
  pointer(element, 'pointerdown', x, y)
  pointer(element, 'pointerup', x, y)
}

function pressSync() {
  now += 500
  tap(screen.getByRole('button', { name: /SYNC/ }))
}

function storedProfile(): CalibrationProfile {
  const raw = localStorage.getItem('vocal-cue:profiles:test-song')
  return JSON.parse(raw ?? '{}').profiles[0]
}

function cueText(container: HTMLElement) {
  return container.querySelector('.cue-text')?.textContent
}

function stage(container: HTMLElement) {
  const element = container.querySelector('.cue-stage')
  if (!element) throw new Error('cue stage not rendered')
  return element
}

describe('PerformScreen', () => {
  test('shows the current line big and the next one below', () => {
    const { container } = renderScreen()
    expect(cueText(container)).toBe('Первая')
    expect(screen.getByText('Вторая')).toBeInTheDocument()
  })

  test('play from a standstill syncs the first line to that moment', () => {
    renderScreen()

    fireEvent.click(screen.getByLabelText('Play'))

    expect(storedProfile()).toMatchObject({ offset: -10, speed: 1 })
    expect(screen.getByText('SYNCED')).toBeInTheDocument()
  })

  test('resuming after a pause does not sync again', () => {
    renderScreen()

    fireEvent.click(screen.getByLabelText('Play'))
    fireEvent.click(screen.getByLabelText('Пауза'))
    fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))
    fireEvent.click(screen.getByLabelText('Play'))

    expect(storedProfile()).toMatchObject({ offset: -10 })
  })

  test('play toggles the timer', () => {
    renderScreen()

    fireEvent.click(screen.getByLabelText('Play'))
    expect(screen.getByLabelText('Пауза')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Пауза'))
    expect(screen.getByLabelText('Play')).toBeInTheDocument()
  })

  test('jumps five seconds at a time and never below zero', () => {
    renderScreen()

    fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))
    expect(screen.getByText('0:05')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Назад 5 секунд'))
    fireEvent.click(screen.getByLabelText('Назад 5 секунд'))
    expect(screen.getByText('0:00')).toBeInTheDocument()
  })

  test('goes back to the library', () => {
    const { onBack } = renderScreen()
    fireEvent.click(screen.getByLabelText('Назад в библиотеку'))
    expect(onBack).toHaveBeenCalled()
  })

  test('SYNC re-anchors the current line and saves it', () => {
    renderScreen()

    pressSync()

    expect(storedProfile()).toMatchObject({ offset: -10, speed: 1 })
  })

  test('a long press on SYNC does nothing', () => {
    renderScreen()

    const button = screen.getByRole('button', { name: /SYNC/ })
    pointer(button, 'pointerdown')
    now += 1500
    pointer(button, 'pointerup')

    expect(storedProfile()).toMatchObject({ offset: 0 })
  })

  test('a second SYNC inside the cooldown is ignored', () => {
    renderScreen()

    pressSync()
    fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))

    now += 50
    tap(screen.getByRole('button', { name: /SYNC/ }))

    expect(storedProfile()).toMatchObject({ offset: -10 })
  })

  test('shows the current offset without opening the panel', () => {
    renderScreen()

    expect(screen.getByText('сдвиг +0.00 s')).toBeInTheDocument()

    pressSync()

    expect(screen.getByText('сдвиг -10.00 s')).toBeInTheDocument()
  })

  /* Hidden with the calibration panel — no way to change tempo from the UI now.
  test('shows the tempo in the readout only once it differs', () => {
    renderScreen()
    fireEvent.click(screen.getByLabelText('Калибровка'))

    fireEvent.click(screen.getByText('+0.1%'))

    expect(screen.getByText('сдвиг +0.00 s · темп 100.1%')).toBeInTheDocument()
  }) */

  test('a SYNC can be taken back', () => {
    renderScreen()

    pressSync()
    expect(storedProfile()).toMatchObject({ offset: -10 })

    fireEvent.click(screen.getByText('Вернуть как было'))

    expect(storedProfile()).toMatchObject({ offset: 0, speed: 1 })
    expect(screen.queryByText('Вернуть как было')).not.toBeInTheDocument()
  })

  test('the offer to take a SYNC back expires', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      renderScreen()
      pressSync()
      expect(screen.getByText('Вернуть как было')).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(5000)
      })

      expect(screen.queryByText('Вернуть как было')).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  test('swiping left shows the next line and right goes back', () => {
    const { container } = renderScreen()

    pointer(stage(container), 'pointerdown', 240, 300)
    now += 200
    pointer(stage(container), 'pointerup', 100, 305)
    expect(cueText(container)).toBe('Вторая')

    pointer(stage(container), 'pointerdown', 100, 300)
    now += 200
    pointer(stage(container), 'pointerup', 240, 305)
    expect(cueText(container)).toBe('Первая')
  })

  test('a mostly vertical drag is not a swipe', () => {
    const { container } = renderScreen()

    pointer(stage(container), 'pointerdown', 240, 100)
    now += 200
    pointer(stage(container), 'pointerup', 170, 400)

    expect(cueText(container)).toBe('Первая')
  })

  test('a single tap on the text does nothing, a double tap plays', () => {
    const { container } = renderScreen()

    tap(stage(container), 150, 300)
    expect(screen.getByLabelText('Play')).toBeInTheDocument()

    now += 100
    tap(stage(container), 150, 300)
    expect(screen.getByLabelText('Пауза')).toBeInTheDocument()
  })

  test('two taps too far apart are not a double tap', () => {
    const { container } = renderScreen()

    tap(stage(container), 150, 300)
    now += 900
    tap(stage(container), 150, 300)

    expect(screen.getByLabelText('Play')).toBeInTheDocument()
  })
})

/* Both suites cover features hidden for now: the calibration panel and the
   backing-track picker.

describe('PerformScreen calibration panel', () => {
  function openPanel() {
    fireEvent.click(screen.getByLabelText('Калибровка'))
  }

  test('nudges offset and speed and saves both', () => {
    renderScreen()
    openPanel()

    fireEvent.click(screen.getByText('+0.2'))
    fireEvent.click(screen.getByText('−0.1%'))

    expect(screen.getByText('+0.20 s')).toBeInTheDocument()
    expect(screen.getByText('99.9%')).toBeInTheDocument()
    expect(storedProfile()).toMatchObject({ offset: 0.2, speed: 0.999 })
  })

  test('speed cannot leave the 95–105% range', () => {
    renderScreen()
    openPanel()

    for (let i = 0; i < 80; i++) fireEvent.click(screen.getByText('+0.1%'))

    expect(screen.getByText('105.0%')).toBeInTheDocument()
  })

  test('resets the calibration', () => {
    renderScreen()
    openPanel()

    fireEvent.click(screen.getByText('+0.2'))

    const reset = screen.getByLabelText('Сбросить калибровку')
    expect(reset).toHaveTextContent('Сбросить')
    fireEvent.click(reset)

    expect(screen.getByText('+0.00 s')).toBeInTheDocument()
  })

  test('two-point calibration solves offset and speed from two taps', () => {
    renderScreen()
    openPanel()
    fireEvent.click(screen.getByLabelText('Калибровка по двум точкам'))

    pressSync()
    expect(storedProfile()).toMatchObject({ offset: -10 })

    // Move to the second line: 30 s of playback, 30 s of reference.
    for (let i = 0; i < 6; i++) {
      fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))
    }
    expect(screen.getByText('2 / 3')).toBeInTheDocument()

    pressSync()

    const profile = storedProfile()
    expect(profile.anchors).toEqual([
      { reference: 10, playback: 0 },
      { reference: 40, playback: 30 }
    ])
    expect(profile.speed).toBe(1)
    expect(profile.offset).toBe(-10)
  })

  test('warns when the second point is too close to the first', () => {
    renderScreen()
    openPanel()
    fireEvent.click(screen.getByLabelText('Калибровка по двум точкам'))

    pressSync()
    // Still on the same line, so the two points cannot give a tempo.
    fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))
    pressSync()

    expect(screen.getByText(/Точки слишком близко/)).toBeInTheDocument()
  })

  test('resets the collected points', () => {
    renderScreen()
    openPanel()
    fireEvent.click(screen.getByLabelText('Калибровка по двум точкам'))

    pressSync()
    fireEvent.click(screen.getByText('Сбросить точки'))

    expect(screen.getByText('Сбросить точки')).toBeDisabled()
  })

  test('resets the song timer', () => {
    renderScreen()
    fireEvent.click(screen.getByLabelText('Вперёд 5 секунд'))
    openPanel()

    fireEvent.click(screen.getByText('Reset song timer'))

    expect(screen.getByText('0:00')).toBeInTheDocument()
  })
})

describe('PerformScreen profiles', () => {
  test('adds a profile, switches to it and keeps calibration apart', () => {
    renderScreen()

    fireEvent.click(screen.getByLabelText('Калибровка'))
    fireEvent.click(screen.getByText('+0.2'))

    fireEvent.click(screen.getByRole('button', { name: /Original/ }))
    fireEvent.change(screen.getByLabelText('Название нового профиля'), {
      target: { value: 'x-minus 744302' }
    })
    fireEvent.click(screen.getByLabelText('Добавить профиль'))

    expect(screen.getByRole('button', { name: /x-minus 744302/ })).toBeInTheDocument()

    fireEvent.click(screen.getByText('+0.2'))
    expect(screen.getByText('+0.40 s')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /x-minus 744302/ }))
    fireEvent.click(screen.getByText('Original'))

    expect(screen.getByText('+0.20 s')).toBeInTheDocument()
  })

  test('renames the active profile', () => {
    const { container } = renderScreen()

    fireEvent.click(screen.getByRole('button', { name: /Original/ }))
    fireEvent.click(screen.getByText('Переименовать'))
    fireEvent.change(screen.getByLabelText('Новое имя профиля'), {
      target: { value: 'Версия преподавателя' }
    })
    fireEvent.click(screen.getByText('OK'))

    expect(container.querySelector('.profile-name')).toHaveTextContent(
      'Версия преподавателя'
    )
  })

  test('the last profile cannot be deleted', () => {
    renderScreen()

    fireEvent.click(screen.getByRole('button', { name: /Original/ }))
    expect(screen.getByLabelText('Удалить профиль')).toBeDisabled()
  })
})

*/
