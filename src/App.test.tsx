import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import App from './App'
import { songs as seedSongs } from './songs'

const LRC = '[00:18.40]Первая фраза\n[00:22.10]Вторая фраза'

const seedTitle = seedSongs[0].title

function addSong(title: string) {
  fireEvent.click(screen.getByLabelText('Добавить песню'))
  fireEvent.change(screen.getByLabelText('Название'), { target: { value: title } })
  fireEvent.change(screen.getByLabelText('Текст в формате LRC'), {
    target: { value: LRC }
  })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
}

describe('App', () => {
  test('starts on the library and shows the seeded songs', () => {
    render(<App />)
    expect(screen.getByText('Библиотека')).toBeInTheDocument()
    expect(screen.getByText(seedTitle)).toBeInTheDocument()
  })

  test('opens a song and comes back', () => {
    render(<App />)

    fireEvent.click(screen.getByText(seedTitle))
    expect(screen.getByText('SYNC CURRENT LINE')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Назад в библиотеку'))
    expect(screen.getByText('Библиотека')).toBeInTheDocument()
  })

  test('switches a timed song to the page view and back', () => {
    render(<App />)

    fireEvent.click(screen.getByText(seedTitle))
    fireEvent.click(screen.getByLabelText('По куплетам'))
    expect(screen.getByLabelText('Следующие строки')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('По одной строке'))
    expect(screen.getByText('SYNC CURRENT LINE')).toBeInTheDocument()
  })

  test('a song without timings has both views, turned by hand', () => {
    render(<App />)

    fireEvent.click(screen.getByText('Не покидай меня'))
    expect(screen.queryByText('SYNC CURRENT LINE')).not.toBeInTheDocument()
    expect(screen.getByText('1 / 35')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('По куплетам'))
    expect(screen.getByText('1 / 11')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('По одной строке'))
    expect(screen.getByText('1 / 35')).toBeInTheDocument()
  })

  test('adds a song, keeps it after a reload and can delete it', () => {
    const { unmount } = render(<App />)

    addSong('Моя песня')
    expect(screen.getByText('Моя песня')).toBeInTheDocument()

    unmount()
    render(<App />)
    expect(screen.getByText('Моя песня')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Удалить Моя песня'))
    expect(screen.queryByText('Моя песня')).not.toBeInTheDocument()
  })

  test('edits an added song', () => {
    render(<App />)

    addSong('Моя песня')
    fireEvent.click(screen.getByLabelText('Править Моя песня'))
    fireEvent.change(screen.getByLabelText('Исполнитель'), { target: { value: 'Я' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    expect(screen.getByText('Я')).toBeInTheDocument()
  })

  test('cancels adding a song', () => {
    render(<App />)

    fireEvent.click(screen.getByLabelText('Добавить песню'))
    fireEvent.click(screen.getByLabelText('Отмена'))

    expect(screen.getByText('Библиотека')).toBeInTheDocument()
  })

  test('keeps calibration per song', () => {
    render(<App />)

    // Play syncs the first line to the moment it is pressed.
    fireEvent.click(screen.getByText(seedTitle))
    fireEvent.click(screen.getByLabelText('Play'))
    const readout = screen.getByText(/сдвиг/).textContent
    fireEvent.click(screen.getByLabelText('Назад в библиотеку'))

    fireEvent.click(screen.getAllByText(seedTitle)[0])

    expect(screen.getByText(/сдвиг/)).toHaveTextContent(String(readout))
  })
})
