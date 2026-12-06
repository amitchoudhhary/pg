import { useState } from 'react'
import api, { errMsg } from '../api'

const empty = {
  name: '',
  mobile: '',
  age: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  roomType: 'Non-AC',
  sharing: 2,
  roomNumber: '',
  monthlyRent: '',
}

export default function StudentForm({ student, onClose, onSaved }) {
  const editing = Boolean(student)
  const [form, setForm] = useState(
    editing
      ? { ...empty, ...student, mobile: student.mobile.replace('+91', ''), joiningDate: student.joiningDate.slice(0, 10), nextDueDate: student.nextDueDate.slice(0, 10) }
      : empty,
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const payload = { ...form, age: Number(form.age), sharing: Number(form.sharing), monthlyRent: Number(form.monthlyRent) }
      const res = editing ? await api.put(`/students/${student._id}`, payload) : await api.post('/students', payload)
      onSaved(res.data)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <form className="modal card" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>{editing ? 'Edit student' : 'Add student'}</h3>
        <div className="grid2">
          <label>Full name<input value={form.name} onChange={set('name')} required /></label>
          <label>
            Mobile number
            <input
              inputMode="numeric"
              placeholder="10-digit number"
              value={form.mobile}
              onChange={set('mobile')}
              required
            />
          </label>
          <label>Age<input type="number" min="5" max="100" value={form.age} onChange={set('age')} required /></label>
          <label>Joining date<input type="date" value={form.joiningDate} onChange={set('joiningDate')} required /></label>
          <label>
            Room type
            <select value={form.roomType} onChange={set('roomType')}>
              <option>AC</option>
              <option>Non-AC</option>
            </select>
          </label>
          <label>
            Sharing
            <select value={form.sharing} onChange={set('sharing')}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n} seater</option>
              ))}
            </select>
          </label>
          <label>Room number<input value={form.roomNumber} onChange={set('roomNumber')} placeholder="e.g. 204" /></label>
          <label>Monthly rent (₹)<input type="number" min="0" value={form.monthlyRent} onChange={set('monthlyRent')} required /></label>
          {editing && (
            <label>
              Next rent due date
              <input type="date" value={form.nextDueDate} onChange={set('nextDueDate')} required />
            </label>
          )}
        </div>
        {!editing && <p className="muted small">An OTP will be sent to this mobile number. Ask the student for it to verify.</p>}
        {error && <div className="alert error">{error}</div>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save' : 'Add & send OTP'}</button>
        </div>
      </form>
    </div>
  )
}
