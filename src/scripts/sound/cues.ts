export type Cue = 'tick' | 'pop'

export interface CueSpec {
  wave: OscillatorType
  from: number
  to: number
  ms: number
  gain: number
}

export const CUES: Record<Cue, CueSpec> = {
  tick: { wave: 'square', from: 2400, to: 1800, ms: 28, gain: 0.04 },
  pop: { wave: 'triangle', from: 520, to: 180, ms: 90, gain: 0.12 },
}

/** How long the visual waits after its cue starts, so sound and motion feel tied together. */
export const SOUND_LEAD_MS = 30

/** A cue played again inside this window is dropped, so fast hovering never machine-guns. */
export const CUE_GAP_MS = 60

export const STORAGE_KEY = 'rabbyte:sound'
