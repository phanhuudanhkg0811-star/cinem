import { useEffect, useRef, useState } from 'react'

const SCRIPT_ID = 'cinem-google-identity'
const SDK_URL = 'https://accounts.google.com/gsi/client'

let sdkPromise

function loadGoogleSdk() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id)
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      let script = document.getElementById(SCRIPT_ID)
      const created = !script
      if (created) {
        script = document.createElement('script')
        script.id = SCRIPT_ID
        script.src = SDK_URL
        script.async = true
      }

      const cleanUp = () => {
        window.clearTimeout(timer)
        script.removeEventListener('load', onLoad)
        script.removeEventListener('error', onFailure)
      }
      const onFailure = () => {
        cleanUp()
        script.remove()
        reject(new Error('Google sign-in SDK unavailable'))
      }
      const onLoad = () => {
        const sdk = window.google?.accounts?.id
        if (!sdk) {
          onFailure()
          return
        }
        cleanUp()
        resolve(sdk)
      }
      const timer = window.setTimeout(onFailure, 10000)
      script.addEventListener('load', onLoad)
      script.addEventListener('error', onFailure)
      if (created) document.head.appendChild(script)
    }).catch((error) => {
      sdkPromise = undefined
      throw error
    })
  }
  return sdkPromise
}

export function GoogleAuthButton({ onCredential, signUp = false, disabled = false }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  const container = useRef(null)
  const [state, setState] = useState('loading')

  useEffect(() => {
    if (!clientId) return
    let active = true
    let observer
    const node = container.current
    loadGoogleSdk().then((sdk) => {
      if (!active || !node) return
      sdk.initialize({
        client_id: clientId,
        callback: (response) => {
          if (active && response.credential) void onCredential(response.credential)
        }
      })

      let previousWidth
      const render = () => {
        const width = Math.min(400, Math.floor(node.getBoundingClientRect().width))
        if (width <= 0 || width === previousWidth) return
        previousWidth = width
        node.replaceChildren()
        sdk.renderButton(node, {
          theme: 'filled_black',
          size: 'large',
          width,
          text: signUp ? 'signup_with' : 'continue_with',
          shape: 'pill',
          locale: 'vi'
        })
      }
      render()
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(render)
        observer.observe(node)
      }
      setState('ready')
    }).catch(() => {
      if (active) setState('unavailable')
    })
    return () => {
      active = false
      observer?.disconnect()
      node?.replaceChildren()
    }
  }, [clientId, onCredential, signUp])

  if (!clientId || state === 'unavailable') {
    return (
      <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 16 }}>
        Hiện chưa thể dùng Google. Bạn vẫn có thể dùng tài khoản Cinem.
      </p>
    )
  }

  return (
    <>
      {state === 'loading' && (
        <p role="status" style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center' }}>
          Đang tải đăng nhập Google…
        </p>
      )}
      <div
        ref={container}
        aria-busy={state === 'loading' || disabled}
        inert={disabled}
        style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
      />
      {state === 'ready' && (
        <div className="auth-divider"><span>Hoặc bằng tài khoản Cinem</span></div>
      )}
    </>
  )
}
