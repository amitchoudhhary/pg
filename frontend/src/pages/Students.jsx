import { useCallback, useEffect, useState } from 'react'
import api, { errMsg, fmtDate, inr } from '../api'
import StudentForm from '../components/StudentForm.jsx'
import OtpModal from '../components/OtpModal.jsx'

export default function Students() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ q: '', roomType: '', sharing: '', due: '', status: '' })
  const [formFor, setFormFor] = useState(null) // null | 'new' | student
  const [otpFor, setOtpFor] = useState(null) // { student, notice }
  const [openId, setOpenId] = useState(null) // which card is expanded
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
      setList((await api.get('/students', { params })).data)
      setError('')
    } catch (err) {
      setError(errMsg(err))
    }
  }, [filters])

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [load])

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  const onSaved = (data) => {
    setFormFor(null)
    load()
    const s = data.student
    if (s && !s.verified) setOtpFor({ student: s, notice: data.warning || data.message })
    else flash(data.message || 'Saved')
  }

  const markPaid = async (s) => {
    const input = prompt(`Rent received from ${s.name}. Amount (₹):`, s.monthlyRent)
    if (input === null) return
    try {
      await api.post(`/students/${s._id}/pay`, { amount: input })
      flash(`Rent marked paid for ${s.name}. Reminders stopped.`)
      load()
    } catch (err) {
      alert(errMsg(err))
    }
  }

  const remind = async (s) => {
    if (!confirm(`Send rent reminder SMS to ${s.name} (${s.mobile}) now?`)) return
    try {
      const r = await api.post(`/students/${s._id}/remind`)
      flash(r.data.message)
      load()
    } catch (err) {
      alert(errMsg(err))
    }
  }

  const remove = async (s) => {
    if (!confirm(`Delete ${s.name} and all their payment records?`)) return
    try {
      await api.delete(`/students/${s._id}`)
      flash('Student deleted')
      setOpenId(null)
      load()
    } catch (err) {
      alert(errMsg(err))
    }
  }

  const toggleStatus = async (s) => {
    try {
      await api.put(`/students/${s._id}`, { status: s.status === 'active' ? 'left' : 'active' })
      load()
    } catch (err) {
      alert(errMsg(err))
    }
  }

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })
  const overdue = (s) => s.status === 'active' && new Date(s.nextDueDate) <= new Date()
  const canMarkPaid = (s) => s.status === 'active' && new Date(s.nextDueDate) <= new Date(Date.now() + 7 * 864e5)

  return (
    <>
      <div className="row between wrap">
        <h2>Students {list && <span className="muted small">({list.length})</span>}</h2>
        <button className="btn primary" onClick={() => setFormFor('new')}>+ Add student</button>
      </div>

      <div className="card filters">
        <input placeholder="Search name or mobile" value={filters.q} onChange={setF('q')} />
        <select value={filters.roomType} onChange={setF('roomType')}>
          <option value="">All room types</option>
          <option>AC</option>
          <option>Non-AC</option>
        </select>
        <select value={filters.sharing} onChange={setF('sharing')}>
          <option value="">All sharing</option>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} seater</option>)}
        </select>
        <select value={filters.due} onChange={setF('due')}>
          <option value="">Rent: all</option>
          <option value="overdue">Rent pending</option>
        </select>
        <select value={filters.status} onChange={setF('status')}>
          <option value="">Active + left</option>
          <option value="active">Active</option>
          <option value="left">Left</option>
        </select>
      </div>

      {toast && <div className="alert ok">{toast}</div>}
      {error && <div className="alert error">{error}</div>}

      {!list ? (
        <p className="muted">Loading...</p>
      ) : list.length === 0 ? (
        <div className="card"><p className="muted">No students found. Click "Add student" to begin.</p></div>
      ) : (
        <div className="student-grid">
          {list.map((s) => {
            const open = openId === s._id
            return (
              <div key={s._id} className={`card student-card ${open ? 'open' : ''} ${s.status === 'left' ? 'faded' : ''}`}>
                {/* Always visible: name, mobile, room number */}
                <button className="student-head" onClick={() => setOpenId(open ? null : s._id)}>
                  <div className="avatar">{s.name.charAt(0).toUpperCase()}</div>
                  <div className="student-main">
                    <strong>{s.name}</strong>
                    <span>📱 {s.mobile}</span>
                    <span>🚪 Room {s.roomNumber || '-'}</span>
                  </div>
                  <div className="student-side">
                    {overdue(s) && <span className="badge bad">Rent pending</span>}
                    {!s.verified && <span className="badge warn">Not verified</span>}
                    <span className="chev">{open ? '▲' : '▼'}</span>
                  </div>
                </button>

                {/* Shown after click */}
                {open && (
                  <div className="student-body">
                    <dl className="details">
                      <div><dt>Age</dt><dd>{s.age}</dd></div>
                      <div><dt>Room type</dt><dd>{s.roomType}</dd></div>
                      <div><dt>Sharing</dt><dd>{s.sharing} seater</dd></div>
                      <div><dt>Joining date</dt><dd>{fmtDate(s.joiningDate)}</dd></div>
                      <div><dt>Monthly rent</dt><dd>{inr(s.monthlyRent)}</dd></div>
                      <div><dt>Next due date</dt><dd>{fmtDate(s.nextDueDate)}</dd></div>
                      <div><dt>Last paid</dt><dd>{fmtDate(s.lastPaidDate)}</dd></div>
                      <div><dt>Reminders sent</dt><dd>{s.reminderCount}</dd></div>
                      <div><dt>Status</dt><dd>{s.status === 'active' ? 'Active' : 'Left'}</dd></div>
                      <div>
                        <dt>Mobile</dt>
                        <dd>
                          {s.verified ? (
                            <span className="badge ok">✓ verified</span>
                          ) : (
                            <button className="link" onClick={() => setOtpFor({ student: s })}>Verify now</button>
                          )}
                        </dd>
                      </div>
                    </dl>
                    <div className="actions">
                      {canMarkPaid(s) && <button className="btn small primary" onClick={() => markPaid(s)}>Mark paid</button>}
                      {overdue(s) && s.verified && <button className="btn small" onClick={() => remind(s)}>Send reminder</button>}
                      <button className="btn small" onClick={() => setFormFor(s)}>Edit</button>
                      <button className="btn small" onClick={() => toggleStatus(s)}>{s.status === 'active' ? 'Mark left' : 'Re-activate'}</button>
                      <button className="btn small danger" onClick={() => remove(s)}>Delete</button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {formFor && (
        <StudentForm student={formFor === 'new' ? null : formFor} onClose={() => setFormFor(null)} onSaved={onSaved} />
      )}
      {otpFor && (
        <OtpModal
          student={otpFor.student}
          notice={otpFor.notice}
          onClose={() => setOtpFor(null)}
          onVerified={() => {
            setOtpFor(null)
            flash('Mobile number verified ✓')
            load()
          }}
        />
      )}
    </>
  )
}
