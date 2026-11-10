import { useState, useEffect, useCallback } from 'react'
import { AuthContext } from './authContextInstance'
import { authService } from '../services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Listen to silent refresh expiration
  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null)
    }

    window.addEventListener('cinem:auth_expired', handleAuthExpired)
    return () => window.removeEventListener('cinem:auth_expired', handleAuthExpired)
  }, [])

  // Restore session from HttpOnly Cookie on initial page load / F5
  useEffect(() => {
    let isMounted = true

    const initAuth = async () => {
      try {
        // Attempt silent refresh via backend HttpOnly cookie
        await authService.refreshToken()
        // If refresh succeeded, fetch current user profile
        const userProfile = await authService.getCurrentUser()
        if (isMounted && userProfile) {
          setUser(userProfile)
        }
      } catch {
        // Expected when user is not logged in yet or cookie expired
        if (isMounted) setUser(null)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initAuth()

    return () => {
      isMounted = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await authService.login({ email, password })
    if (data?.user) {
      setUser(data.user)
      return data.user
    }
    return null
  }, [])

  const loginWithGoogle = useCallback(async (idToken) => {
    const data = await authService.loginWithGoogle(idToken)
    if (data?.user) {
      setUser(data.user)
      return data.user
    }
    return null
  }, [])

  const register = useCallback(async (memberData) => {
    const data = await authService.register(memberData)
    if (data?.user) {
      setUser(data.user)
      return data.user
    }
    return null
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (profileData) => {
    const updated = await authService.updateProfile(profileData)
    if (updated) {
      setUser((prev) => ({ ...prev, ...updated }))
      return updated
    }
    return null
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginWithGoogle,
        register,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
