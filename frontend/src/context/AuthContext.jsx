import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const MOCK_USER = { id: 'mock-user-001', name: 'Priya Sharma', email: 'priya.sharma@idfcfirst.com' }

export function AuthProvider({ children }) {
  const [user] = useState(MOCK_USER) // dev: always logged in
  return <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
