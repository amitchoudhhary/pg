/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from 'react'
import api from './api'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [owner, setOwner] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nk_owner'))
    } catch {
      return null
    }
  })

  const save = (data) => {
    localStorage.setItem('nk_token', data.token)
    localStorage.setItem('nk_owner', JSON.stringify(data.owner))
    setOwner(data.owner)
  }

  const login = async (email, password) => save((await api.post('/auth/login', { email, password })).data)
  const register = async (form) => save((await api.post('/auth/register', form)).data)
  const logout = () => {
    localStorage.removeItem('nk_token')
    localStorage.removeItem('nk_owner')
    setOwner(null)
  }

  return <AuthCtx.Provider value={{ owner, login, register, logout }}>{children}</AuthCtx.Provider>
}
