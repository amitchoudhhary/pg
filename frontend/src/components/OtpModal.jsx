import { useState } from 'react'
import api, { errMsg } from '../api'

export default function OtpModal({ student, notice, onClose, onVerified }) {
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState(notice || '')
  const [busy, setBusy] = useState(false)

  const verify = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.post(`/students/${student._id}/verify-otp`, { otp })
      onVerified()
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setError('')
    try {
      const r = await api.post(`/students/${student._id}/resend-otp`)
      setInfo(r.data.message)
    } catch (err) {
      setError(errMsg(err))
    }
  }

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form className="modal card small-modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={verify}>
        <h3>Verify mobile number</h3>
        <p>
          Enter the 6-digit OTP sent to <strong>{student.name}</strong> on <strong>{student.mobile}</strong>.
        </p>
        <input
          className="otp"
          inputMode="numeric"
          maxLength={6}
          autoFocus
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          placeholder="------"
        />
        {info && <div className="alert ok">{info}</div>}
        {error && <div className="alert error">{error}</div>}
        <div className="row between">
          <button type="button" className="btn ghost" onClick={resend}>Resend OTP</button>
          <div className="row">
            <button type="button" className="btn ghost" onClick={onClose}>Later</button>
            <button className="btn primary" disabled={busy || otp.length !== 6}>Verify</button>
          </div>
        </div>
      </form>
    </div>
  )
}
