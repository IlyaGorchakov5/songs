import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import PagesScreen from './PagesScreen'
import type { LibrarySong } from '../types'

const song: LibrarySong = {
  id: 'pages-song',
  title: 'Тест',
  artist: 'Никто',
  origin: 'user',
  cues: Array.from({ length: 8 }, (_, index) => ({
    start: index,
    text: `Строка ${index + 1}`
  }))
}

function shownLines(container: HTMLElement) {
  return [...container.querySelectorAll('.page-line')].map((line) => line.textContent)
}

function swipe(element: Element, dx: number) {
  fireEvent(element, new MouseEvent('pointerdown', { bubbles: true, clientX: 200 }))
  fireEvent(element, new MouseEvent('pointerup', { bubbles: true, clientX: 200 + dx }))
}

describe('PagesScreen', () => {
  test('shows four lines and turns pages with the big buttons', () => {
    const { container } = render(
      <PagesScreen song={song} onBack={vi.fn()} onSwitchMode={vi.fn()} />
    )

    expect(shownLines(container)).toEqual([
      'Строка 1',
      'Строка 2',
      'Строка 3',
      'Строка 4'
    ])
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.getByLabelText('Предыдущие строки')).toBeDisabled()

    fireEvent.click(screen.getByLabelText('Следующие строки'))
    expect(shownLines(container)).toEqual([
      'Строка 5',
      'Строка 6',
      'Строка 7',
      'Строка 8'
    ])
    expect(screen.getByLabelText('Следующие строки')).toBeDisabled()

    fireEvent.click(screen.getByLabelText('Предыдущие строки'))
    expect(shownLines(container)).toEqual([
      'Строка 1',
      'Строка 2',
      'Строка 3',
      'Строка 4'
    ])
  })

  test('turns pages with a swipe', () => {
    const { container } = render(
      <PagesScreen song={song} onBack={vi.fn()} onSwitchMode={vi.fn()} />
    )
    const stage = container.querySelector('.page-stage')!

    swipe(stage, -120)
    expect(screen.getByText('2 / 2')).toBeInTheDocument()

    swipe(stage, 120)
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })

  test('switches to the one-line view', () => {
    const onSwitchMode = vi.fn()
    render(<PagesScreen song={song} onBack={vi.fn()} onSwitchMode={onSwitchMode} />)

    fireEvent.click(screen.getByLabelText('По одной строке'))
    expect(onSwitchMode).toHaveBeenCalled()
  })

  test('in the one-line view shows one line and the next one below', () => {
    const { container } = render(
      <PagesScreen song={song} onBack={vi.fn()} onSwitchMode={vi.fn()} singleLine />
    )

    expect(container.querySelector('.cue-text')?.textContent).toBe('Строка 1')
    expect(container.querySelector('.next-cue')?.textContent).toBe('Строка 2')
    expect(screen.getByText('1 / 8')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Следующие строки'))
    expect(container.querySelector('.cue-text')?.textContent).toBe('Строка 2')
    expect(screen.getByLabelText('По куплетам')).toBeInTheDocument()
  })
})
