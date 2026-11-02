import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import LibraryScreen from './LibraryScreen'
import type { LibrarySong } from '../types'

const songs: LibrarySong[] = [
  {
    id: 'bereza',
    title: 'Берёза',
    artist: 'Иванов',
    origin: 'seed',
    cues: [{ start: 1, text: 'Раз' }]
  },
  {
    id: 'klen',
    title: 'Клён',
    artist: 'Петров',
    origin: 'user',
    cues: [
      { start: 1, text: 'Раз' },
      { start: 2, text: 'Два' }
    ]
  }
]

function renderScreen(overrides: Partial<Parameters<typeof LibraryScreen>[0]> = {}) {
  const props = {
    songs,
    onOpen: vi.fn(),
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    ...overrides
  }
  render(<LibraryScreen {...props} />)
  return props
}

describe('LibraryScreen', () => {
  test('lists every song with its artist', () => {
    renderScreen()

    expect(screen.getByText('Берёза')).toBeInTheDocument()
    expect(screen.getByText('Иванов')).toBeInTheDocument()
    expect(screen.getByText('Петров')).toBeInTheDocument()
  })

  test('filters by title', () => {
    renderScreen()

    fireEvent.change(screen.getByLabelText('Поиск песни'), { target: { value: 'клё' } })

    expect(screen.getByText('Клён')).toBeInTheDocument()
    expect(screen.queryByText('Берёза')).not.toBeInTheDocument()
  })

  test('filters by artist', () => {
    renderScreen()

    fireEvent.change(screen.getByLabelText('Поиск песни'), {
      target: { value: 'иванов' }
    })

    expect(screen.getByText('Берёза')).toBeInTheDocument()
    expect(screen.queryByText('Клён')).not.toBeInTheDocument()
  })

  test('explains an empty result', () => {
    renderScreen()

    fireEvent.change(screen.getByLabelText('Поиск песни'), { target: { value: 'зззз' } })

    expect(screen.getByText(/Ничего не нашлось/)).toBeInTheDocument()
  })

  test('opens a song', () => {
    const props = renderScreen()

    fireEvent.click(screen.getByText('Клён'))

    expect(props.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'klen' }))
  })

  test('offers edit and delete only for user songs', () => {
    const props = renderScreen()

    expect(screen.queryByLabelText('Править Берёза')).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Править Клён'))
    fireEvent.click(screen.getByLabelText('Удалить Клён'))

    expect(props.onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 'klen' }))
    expect(props.onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 'klen' }))
  })

  test('adds a song', () => {
    const props = renderScreen()
    fireEvent.click(screen.getByLabelText('Добавить песню'))
    expect(props.onAdd).toHaveBeenCalled()
  })
})
