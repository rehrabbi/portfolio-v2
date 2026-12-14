import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

export { gsap, ScrollTrigger }

const REDUCE = '(prefers-reduced-motion: reduce)'

type Match = (query: string) => { matches: boolean }

/** True unless the visitor asked for reduced motion. */
export function motionAllowed(match: Match = (q) => window.matchMedia(q)): boolean {
  return !match(REDUCE).matches
}

export interface Motion {
  allowed: boolean
  lenis: Lenis | null
}

let motion: Motion | undefined

/** Starts smooth scroll once per page and returns the shared state. */
export function getMotion(): Motion {
  if (motion) return motion

  const allowed = motionAllowed()
  if (!allowed) {
    motion = { allowed, lenis: null }
    return motion
  }

  gsap.registerPlugin(ScrollTrigger)

  const navHeight = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--nav-h'),
  )
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const lenis = new Lenis({
    anchors: { offset: -(navHeight * rem + 16) },
  })

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)

  motion = { allowed, lenis }
  return motion
}
