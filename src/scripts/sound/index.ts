import type { Cue } from './cues'
import { createSoundEngine, type SoundEngine, type StorageLike } from './engine'

let engine: SoundEngine | undefined

function safeStorage(): StorageLike | null {
  try {
    const ls = window.localStorage
    return {
      getItem: (k) => {
        try {
          return ls.getItem(k)
        } catch {
          return null
        }
      },
      setItem: (k, v) => {
        try {
          ls.setItem(k, v)
        } catch {
          // storage can be blocked; the choice still holds for this visit
        }
      },
    }
  } catch {
    return null
  }
}

function contextConstructor(): typeof AudioContext | null {
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function cueTarget(event: Event, attr: string): Element | null {
  const target = event.target
  return target instanceof Element ? target.closest(attr) : null
}

/** The one sound engine for the page, wired to the browser and to the data-cue hooks. */
export function getSound(): SoundEngine {
  if (engine) return engine

  const Ctor = contextConstructor()
  const sound = createSoundEngine({
    storage: safeStorage(),
    createContext: Ctor ? () => new Ctor() : null,
    now: () => performance.now(),
    schedule: (fn, ms) => {
      window.setTimeout(fn, ms)
    },
  })
  engine = sound

  const unlock = () => sound.unlock()
  document.addEventListener('pointerdown', unlock, { once: true, capture: true })
  document.addEventListener('keydown', unlock, { once: true, capture: true })

  const play = (cue: Cue) => sound.play(cue)

  // Hover only: keyboard focus plays nothing, and touch has no hover.
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return
    const el = cueTarget(event, '[data-cue-hover]')
    if (!el) return
    const from = event.relatedTarget
    if (from instanceof Node && el.contains(from)) return
    play('tick')
  })

  document.addEventListener('click', (event) => {
    if (cueTarget(event, '[data-cue-click]')) play('pop')
  })

  return sound
}
