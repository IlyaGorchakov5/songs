export type Cue = {
  start: number
  text: string
  // A blank line stood before this one in the source text: a new stanza.
  breakBefore?: boolean
}

export type Song = {
  id: string
  title: string
  artist: string
  sourceUrl?: string
  duration?: number
  // Lyrics without real timestamps: `start` is just the line number, so the
  // one-line view turns lines by hand instead of running the clock.
  untimed?: boolean
  cues: Cue[]
}

export type Calibration = {
  offset: number
  speed: number
}

// A raw (reference, playback) pair captured by tapping SYNC.
// Independent of the current calibration, so anchors stay valid
// after offset/speed change.
export type Anchor = {
  reference: number
  playback: number
}

// One backing track variant of a song: "Original", "x-minus 744302",
// "Teacher version". Structurally a Calibration, so every timing
// function accepts a profile directly.
export type CalibrationProfile = Calibration & {
  id: string
  name: string
  sourceUrl?: string
  anchors?: Anchor[]
}

export type SongProfiles = {
  profiles: CalibrationProfile[]
  activeId: string
}

export type SongOrigin = 'seed' | 'user'

export type LibrarySong = Song & {
  origin: SongOrigin
}
