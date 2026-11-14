import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Starts every newly opened page at the top. React Router keeps the previous page's
 * scroll position, so without this a page opened from the bottom of a long page
 * also opens at its bottom. Back/forward (POP) and in-page anchors are left alone.
 */
export function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (navigationType === 'POP' || hash) return
    window.scrollTo(0, 0)
  }, [pathname, hash, navigationType])

  return null
}
