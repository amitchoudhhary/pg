import { useState } from 'react'
import { useAuth } from '../auth.jsx'
import { errMsg } from '../api'

export default function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', propertyName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') await login(form.email, form.password)
      else await register(form)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-head">
          <span className="logo big">🏠</span>
          <h1>NestKeeper</h1>
          <p>Rent & student manager for PG and hostel owners</p>
        </div>

        {mode === 'register' && (
          <>
            <label>Your name<input value={form.name} onChange={set('name')} required /></label>
            <label>PG / Hostel name<input value={form.propertyName} onChange={set('propertyName')} required /></label>
          </>
        )}
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" minLength={6} value={form.password} onChange={set('password')} required /></label>

        {error && <div className="alert error">{error}</div>}
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
        </button>
        <p className="switch">
          {mode === 'login' ? 'New owner?' : 'Already registered?'}{' '}
          <a href="#" onClick={(e) => { e.preventDefault(); setError(''); setMode(mode === 'login' ? 'register' : 'login') }}>
            {mode === 'login' ? 'Create an account' : 'Login'}
          </a>
        </p>
      </form>
    </div>
  )
}
