import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Starts every newly opened page at the top. React Router keeps the previous page's
 * scroll position, so without this a page opened from the bottom of a long page
 * also opens at its bottom. Keep native back/forward (POP) restoration, but resolve
 * anchors for client-side links where pushState would not scroll automatically.
 */
export function ScrollToTop() {
  const { pathname, hash, key } = useLocation()
  const anchorNavigation = hash ? key : null
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (navigationType === 'POP') return
    if (hash) {
      let id = hash.slice(1)
      try {
        id = decodeURIComponent(id)
      } catch {
        // A malformed fragment can still match an element's literal ID.
      }
      const target = document.getElementById(id)
      if (!target) return

      // Homepage animations and async movie rails can move an anchor during the
      // first paint. Follow that initial layout briefly, not the user's scroll.
      let frame
      const align = () => {
        window.cancelAnimationFrame(frame)
        frame = window.requestAnimationFrame(() => target.scrollIntoView())
      }
      const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null
      const stopEvents = ['pointerdown', 'wheel', 'touchstart', 'keydown']
      const stop = () => {
        window.clearTimeout(timeout)
        window.cancelAnimationFrame(frame)
        observer?.disconnect()
        stopEvents.forEach((name) => window.removeEventListener(name, stop))
      }
      const timeout = window.setTimeout(stop, 750)
      align()
      observer?.observe(document.body)
      stopEvents.forEach((name) => window.addEventListener(name, stop, { passive: true }))
      return stop
    }
    window.scrollTo(0, 0)
  }, [pathname, hash, navigationType, anchorNavigation])

  return null
}
