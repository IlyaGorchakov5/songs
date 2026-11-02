import { useMemo, useState } from 'react'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import type { LibrarySong } from '../types'
import { pluralLines, searchSongs } from '../library'
import GooseMark from '../components/GooseMark'

type Props = {
  songs: LibrarySong[]
  onOpen: (song: LibrarySong) => void
  onAdd: () => void
  onEdit: (song: LibrarySong) => void
  onDelete: (song: LibrarySong) => void
}

function SongCard({
  song,
  onOpen,
  onEdit,
  onDelete
}: {
  song: LibrarySong
  onOpen: (song: LibrarySong) => void
  onEdit: (song: LibrarySong) => void
  onDelete: (song: LibrarySong) => void
}) {
  return (
    <li className="song-card">
      <button className="song-card-main" onClick={() => onOpen(song)}>
        <span className="song-card-title">{song.title}</span>
        <span className="song-card-sub">
          <span className="song-card-meta">{song.artist}</span>
          <span className="song-card-count">{pluralLines(song.cues.length)}</span>
        </span>
      </button>

      {song.origin === 'user' && (
        <div className="song-card-actions">
          <button
            className="icon-button small"
            aria-label={`Править ${song.title}`}
            onClick={() => onEdit(song)}
          >
            <Pencil size={17} />
          </button>
          <button
            className="icon-button small"
            aria-label={`Удалить ${song.title}`}
            onClick={() => onDelete(song)}
          >
            <Trash2 size={17} />
          </button>
        </div>
      )}
    </li>
  )
}

export default function LibraryScreen({ songs, onOpen, onAdd, onEdit, onDelete }: Props) {
  const [query, setQuery] = useState('')

  const found = useMemo(() => searchSongs(songs, query), [songs, query])

  return (
    <main className="app library">
      <header className="library-head">
        <div>
          <div className="wordmark">
            <GooseMark size={34} />
            <h1 className="library-title">Мурашки</h1>
          </div>
          <p className="library-subtitle">Библиотека</p>
        </div>
        <button className="icon-button" aria-label="Добавить песню" onClick={onAdd}>
          <Plus size={22} />
        </button>
      </header>

      <div className="search-field">
        <Search size={18} />
        <input
          className="search-input"
          type="search"
          value={query}
          placeholder="Название или исполнитель"
          aria-label="Поиск песни"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <section className="library-section">
        <div className="section-head">
          <h2 className="section-title">Все песни</h2>
          <span className="section-count">{found.length}</span>
        </div>
        {found.length === 0 ? (
          <p className="empty-state">
            Ничего не нашлось. Добавьте песню кнопкой «+» и вставьте текст в формате LRC.
          </p>
        ) : (
          <ul className="song-list">
            {found.map((song) => (
              <SongCard
                key={song.id}
                song={song}
                onOpen={onOpen}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
