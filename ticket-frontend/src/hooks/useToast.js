import { useCallback, useEffect, useRef, useState } from 'react'

export function useToast(duration = 2600) {
  const [message, setMessage] = useState('')
  const timerRef = useRef(null)

  const show = useCallback(
    (text) => {
      setMessage(text)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setMessage(''), duration)
    },
    [duration]
  )

  useEffect(() => () => clearTimeout(timerRef.current), [])

  return [message, show]
}
