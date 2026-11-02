import { useState } from 'react'
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react'
import type { ProfilesApi } from '../useProfiles'

type Props = {
  api: ProfilesApi
}

// Which backing track are we singing to today: Original, x-minus 744302,
// teacher version. Picked before the song starts, switchable mid-song.
export default function ProfileBar({ api }: Props) {
  const [open, setOpen] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [renaming, setRenaming] = useState(false)

  function addProfile() {
    const name = draftName.trim()
    if (!name) return
    api.addProfile(name, true)
    setDraftName('')
    setOpen(false)
  }

  function commitRename() {
    const name = draftName.trim()
    if (name) api.renameActive(name)
    setRenaming(false)
    setDraftName('')
  }

  return (
    <div className="profile-bar">
      <button
        className="profile-current"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="profile-name">{api.active.name}</span>
        <ChevronDown size={18} />
      </button>

      {open && (
        <div className="profile-list">
          {api.profiles.map((profile) => (
            <button
              key={profile.id}
              className="profile-row"
              onClick={() => {
                api.selectProfile(profile.id)
                setOpen(false)
              }}
            >
              <span>{profile.name}</span>
              {profile.id === api.active.id && <Check size={18} />}
            </button>
          ))}

          {renaming ? (
            <div className="profile-add">
              <input
                className="text-input"
                value={draftName}
                autoFocus
                aria-label="Новое имя профиля"
                onChange={(event) => setDraftName(event.target.value)}
              />
              <button className="pill-button" onClick={commitRename}>
                OK
              </button>
            </div>
          ) : (
            <div className="profile-add">
              <input
                className="text-input"
                value={draftName}
                placeholder="Название минусовки"
                aria-label="Название нового профиля"
                onChange={(event) => setDraftName(event.target.value)}
              />
              <button
                className="pill-button"
                onClick={addProfile}
                aria-label="Добавить профиль"
              >
                <Plus size={18} />
              </button>
            </div>
          )}

          <div className="profile-actions">
            <button
              className="pill-button"
              onClick={() => {
                setDraftName(api.active.name)
                setRenaming(true)
              }}
            >
              Переименовать
            </button>
            <button
              className="pill-button danger"
              disabled={api.profiles.length < 2}
              onClick={api.removeActive}
              aria-label="Удалить профиль"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
