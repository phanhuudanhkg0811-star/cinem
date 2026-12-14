import { useState, useEffect, useCallback } from 'react'
import { AuthContext } from './authContextInstance'
import { authService } from '../services/authService'
import { loyaltyService } from '../services/loyaltyService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const attachLoyalty = useCallback(async (baseUser) => {
    if (!baseUser) return null
    try {
      const loyaltyData = await loyaltyService.getMyProfile(baseUser)
      if (loyaltyData) {
        return {
          ...baseUser,
          loyalty: {
            points: loyaltyData.currentPoints ?? 0,
            tier: loyaltyData.membershipTier || 'MEMBER',
            profile: loyaltyData
          }
        }
      }
    } catch {
      // offline fallback
    }
    return baseUser
  }, [])

  const syncLoyalty = useCallback((loyaltyData) => {
    if (!loyaltyData) return
    const nextPoints = loyaltyData.currentPoints ?? 0
    const nextTier = loyaltyData.membershipTier || 'MEMBER'
    setUser((prev) => {
      if (!prev) return null
      if (prev.loyalty?.points === nextPoints && prev.loyalty?.tier === nextTier) {
        return prev
      }
      return {
        ...prev,
        loyalty: {
          points: nextPoints,
          tier: nextTier,
          profile: loyaltyData
        }
      }
    })
  }, [])

  const refreshLoyalty = useCallback(async () => {
    if (!user) return null
    try {
      const loyaltyData = await loyaltyService.getMyProfile(user)
      if (loyaltyData) {
        syncLoyalty(loyaltyData)
        return loyaltyData
      }
    } catch {
      // ignore
    }
    return null
  }, [user, syncLoyalty])

  // Listen to loyalty points update event
  useEffect(() => {
    const handleLoyaltyUpdate = () => {
      refreshLoyalty()
    }
    window.addEventListener('cinem:loyalty_updated', handleLoyaltyUpdate)
    return () => window.removeEventListener('cinem:loyalty_updated', handleLoyaltyUpdate)
  }, [refreshLoyalty])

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
          const userWithLoyalty = await attachLoyalty(userProfile)
          if (isMounted) setUser(userWithLoyalty)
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
  }, [attachLoyalty])

  const login = useCallback(
    async (email, password, rememberMe) => {
      const data = await authService.login({ email, password, rememberMe })
      if (data?.user) {
        const enriched = await attachLoyalty(data.user)
        setUser(enriched)
        return enriched
      }
      return null
    },
    [attachLoyalty]
  )

  const loginWithGoogle = useCallback(
    async (idToken) => {
      const data = await authService.loginWithGoogle(idToken)
      if (data?.user) {
        const enriched = await attachLoyalty(data.user)
        setUser(enriched)
        return enriched
      }
      return null
    },
    [attachLoyalty]
  )

  const register = useCallback(
    async (memberData) => {
      const data = await authService.register(memberData)
      if (data?.user) {
        const enriched = await attachLoyalty(data.user)
        setUser(enriched)
        return enriched
      }
      return null
    },
    [attachLoyalty]
  )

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
        updateProfile,
        refreshLoyalty,
        syncLoyalty
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
