import { useCallback, useEffect, useState } from 'react'

/**
 * Runs `fetcher` (wrap it in useCallback so it only changes with its inputs) and tracks the result.
 * Loading is derived (never set synchronously in the effect) and stale responses are ignored.
 */
export function useQuery(fetcher, { enabled = true } = {}) {
  const [state, setState] = useState({ fetcher: null, nonce: -1, data: null, error: null })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    fetcher().then(
      (data) => {
        if (!cancelled) setState({ fetcher, nonce, data, error: null })
      },
      (error) => {
        if (!cancelled) setState({ fetcher, nonce, data: null, error })
      }
    )
    return () => {
      cancelled = true
    }
  }, [fetcher, nonce, enabled])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  const settled = state.fetcher === fetcher && state.nonce === nonce

  return {
    data: settled ? state.data : null,
    error: settled ? state.error : null,
    loading: enabled && !settled,
    reload
  }
}
