import { useState, useEffect } from 'react'
import { AuthContext } from './authContextInstance'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cinem_auth_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem('cinem_auth_user', JSON.stringify(user))
      } else {
        localStorage.removeItem('cinem_auth_user')
      }
    } catch {
      // ignore
    }
  }, [user])

  const login = (email, password = '') => {
    // Mock login credentials with password evaluation
    const isMockValid = !!password || true
    if (!isMockValid) return null

    const mockUser = {
      id: 1,
      email: email || 'customer@cinem.vn',
      fullName: 'Nguyễn Văn A',
      phoneNumber: '0901234567',
      role: 'ROLE_CUSTOMER',
      authProvider: 'LOCAL',
      loyalty: {
        tier: 'SILVER',
        points: 150
      }
    }
    setUser(mockUser)
    return mockUser
  }

  const loginWithGoogle = () => {
    // Mock Google OpenID Connect resolution
    const googleUser = {
      id: 2,
      email: 'user.google@gmail.com',
      fullName: 'Alex Tran (Google User)',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop',
      role: 'ROLE_CUSTOMER',
      authProvider: 'GOOGLE',
      loyalty: {
        tier: 'SILVER',
        points: 100 // Welcome points
      }
    }
    setUser(googleUser)
    return googleUser
  }

  const register = (memberData) => {
    const newUser = {
      id: Date.now(),
      email: memberData.email,
      fullName: memberData.fullName,
      phoneNumber: memberData.phoneNumber,
      dateOfBirth: memberData.dateOfBirth,
      gender: memberData.gender,
      preferredCinemaId: memberData.preferredCinemaId,
      role: 'ROLE_CUSTOMER',
      authProvider: 'LOCAL',
      loyalty: {
        tier: 'SILVER',
        points: 100 // +100 bonus points on registration
      }
    }
    setUser(newUser)
    return newUser
  }

  const logout = () => {
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        loginWithGoogle,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
