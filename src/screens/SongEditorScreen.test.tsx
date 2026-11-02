import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import SongEditorScreen from './SongEditorScreen'
import type { LibrarySong } from '../types'

const LRC = '[00:18.40]Первая фраза\n[00:22.10]Вторая фраза'

const existing: LibrarySong = {
  id: 'klen',
  title: 'Клён',
  artist: 'Петров',
  origin: 'user',
  cues: [{ start: 8, text: 'Раз' }]
}

function renderEditor(initial?: LibrarySong) {
  const onSave = vi.fn()
  const onCancel = vi.fn()
  render(
    <SongEditorScreen
      initial={initial}
      existingIds={['klen']}
      onSave={onSave}
      onCancel={onCancel}
    />
  )
  return { onSave, onCancel }
}

function typeLrc(value: string) {
  fireEvent.change(screen.getByLabelText('Текст в формате LRC'), { target: { value } })
}

describe('SongEditorScreen', () => {
  test('cannot save an empty form', () => {
    renderEditor()
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
  })

  test('reports how many lines were recognised', () => {
    renderEditor()
    typeLrc(LRC)

    expect(screen.getByText('Распознано строк: 2')).toBeInTheDocument()
    expect(screen.getByText('Первая фраза')).toBeInTheDocument()
  })

  test('shows parse errors without blocking the good lines', () => {
    renderEditor()
    typeLrc('просто текст\n[00:10.00]Раз')

    expect(screen.getByText('Распознано строк: 1')).toBeInTheDocument()
    expect(screen.getByText(/Строка 1/)).toBeInTheDocument()
  })

  test('saves a new song with a generated id', () => {
    const { onSave } = renderEditor()

    fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Клён' } })
    fireEvent.change(screen.getByLabelText('Исполнитель'), {
      target: { value: 'Сидоров' }
    })
    typeLrc(LRC)
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave).toHaveBeenCalledWith({
      id: 'клён',
      title: 'Клён',
      artist: 'Сидоров',
      cues: [
        { start: 18.4, text: 'Первая фраза' },
        { start: 22.1, text: 'Вторая фраза' }
      ]
    })
  })

  test('keeps the source url when given', () => {
    const { onSave } = renderEditor()

    fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Тест' } })
    fireEvent.change(screen.getByLabelText(/Ссылка на минусовку/), {
      target: { value: 'https://x-minus.pro/track/1' }
    })
    typeLrc(LRC)
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave.mock.calls[0][0].sourceUrl).toBe('https://x-minus.pro/track/1')
  })

  test('falls back to a placeholder artist', () => {
    const { onSave } = renderEditor()

    fireEvent.change(screen.getByLabelText('Название'), { target: { value: 'Тест' } })
    typeLrc(LRC)
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(onSave.mock.calls[0][0].artist).toBe('Без исполнителя')
  })

  test('shows an existing song back as LRC and keeps its id', () => {
    const { onSave } = renderEditor(existing)

    expect(screen.getByLabelText('Текст в формате LRC')).toHaveValue('[00:08.00]Раз')

    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(onSave.mock.calls[0][0].id).toBe('klen')
  })

  test('fills title and artist from LRC metadata on blur', () => {
    renderEditor()

    typeLrc('[ti:Клён]\n[ar:Синяя птица]\n[00:01.00]Раз')
    fireEvent.blur(screen.getByLabelText('Текст в формате LRC'))

    expect(screen.getByLabelText('Название')).toHaveValue('Клён')
    expect(screen.getByLabelText('Исполнитель')).toHaveValue('Синяя птица')
  })

  test('cancels', () => {
    const { onCancel } = renderEditor()
    fireEvent.click(screen.getByLabelText('Отмена'))
    expect(onCancel).toHaveBeenCalled()
  })
})
