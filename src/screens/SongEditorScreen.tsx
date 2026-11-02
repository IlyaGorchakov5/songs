import { useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { LibrarySong, Song } from '../types'
import { formatLrc, parseLrc } from '../lrc'
import { makeSongId } from '../library'

const LRC_PLACEHOLDER = '[00:18.40]Первая фраза\n[00:22.10]Вторая фраза'
const PREVIEW_LIMIT = 3

type Props = {
  initial?: LibrarySong
  existingIds: string[]
  onSave: (song: Song) => void
  onCancel: () => void
}

export default function SongEditorScreen({
  initial,
  existingIds,
  onSave,
  onCancel
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [artist, setArtist] = useState(initial?.artist ?? '')
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? '')
  const [lrc, setLrc] = useState(() => (initial ? formatLrc(initial.cues) : ''))

  const parsed = useMemo(() => parseLrc(lrc), [lrc])
  const canSave = title.trim().length > 0 && parsed.cues.length > 0

  function save() {
    if (!canSave) return

    const finalTitle = title.trim()
    const song: Song = {
      id: initial?.id ?? makeSongId(finalTitle, existingIds),
      title: finalTitle,
      artist: artist.trim() || parsed.artist || 'Без исполнителя',
      cues: parsed.cues,
      ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
      ...(initial?.duration ? { duration: initial.duration } : {})
    }
    onSave(song)
  }

  function fillFromLrc() {
    if (!title && parsed.title) setTitle(parsed.title)
    if (!artist && parsed.artist) setArtist(parsed.artist)
  }

  return (
    <main className="app editor">
      <header className="topbar">
        <button className="icon-button" aria-label="Отмена" onClick={onCancel}>
          <ArrowLeft size={22} />
        </button>
        <div className="topbar-title">
          <div className="song-title">{initial ? 'Править песню' : 'Новая песня'}</div>
        </div>
        <div className="topbar-spacer" />
      </header>

      <label className="field">
        <span className="field-label">Название</span>
        <input
          className="text-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <label className="field">
        <span className="field-label">Исполнитель</span>
        <input
          className="text-input"
          value={artist}
          onChange={(event) => setArtist(event.target.value)}
        />
      </label>

      <label className="field">
        <span className="field-label">Ссылка на минусовку (необязательно)</span>
        <input
          className="text-input"
          type="url"
          inputMode="url"
          value={sourceUrl}
          onChange={(event) => setSourceUrl(event.target.value)}
        />
      </label>

      <label className="field">
        <span className="field-label">Текст в формате LRC</span>
        <textarea
          className="lrc-input"
          rows={10}
          value={lrc}
          placeholder={LRC_PLACEHOLDER}
          onChange={(event) => setLrc(event.target.value)}
          onBlur={fillFromLrc}
        />
      </label>

      <div className="parse-report">
        <div className="parse-count">Распознано строк: {parsed.cues.length}</div>

        {parsed.cues.slice(0, PREVIEW_LIMIT).map((cue) => (
          <div key={`${cue.start}-${cue.text}`} className="parse-line">
            <span className="parse-time">{cue.start.toFixed(2)}s</span>
            <span>{cue.text}</span>
          </div>
        ))}

        {parsed.errors.map((error) => (
          <div key={error} className="parse-error">
            {error}
          </div>
        ))}
      </div>

      <button className="primary-button" disabled={!canSave} onClick={save}>
        Сохранить
      </button>
    </main>
  )
}
