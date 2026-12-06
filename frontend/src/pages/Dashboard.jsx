import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg, fmtDate, inr } from '../api'

export default function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setD((await api.get('/dashboard')).data)
    } catch (err) {
      setError(errMsg(err))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const markPaid = async (id) => {
    if (!confirm('Mark this month\'s rent as received?')) return
    try {
      await api.post(`/students/${id}/pay`, {})
      load()
    } catch (err) {
      alert(errMsg(err))
    }
  }

  if (error) return <div className="alert error">{error}</div>
  if (!d) return <p className="muted">Loading...</p>

  const stats = [
    ['Active students', d.activeStudents],
    ['Collected this month', inr(d.collectedThisMonth)],
    ['Pending rent', inr(d.pendingAmount)],
    ['Unverified numbers', d.unverified],
  ]

  return (
    <>
      <h2>Dashboard</h2>
      <div className="stats">
        {stats.map(([label, value]) => (
          <div className="card stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Rent pending ({d.overdue.length})</h3>
        <p className="muted small">Students get an SMS every 2 days until you press "Mark paid".</p>
        {d.overdue.length === 0 ? (
          <p className="muted">🎉 Nobody has pending rent.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Mobile</th><th>Rent</th><th>Due since</th><th>Reminders</th><th></th></tr></thead>
              <tbody>
                {d.overdue.map((s) => (
                  <tr key={s._id}>
                    <td>{s.name}</td>
                    <td>{s.mobile}</td>
                    <td>{inr(s.monthlyRent)}</td>
                    <td>{fmtDate(s.nextDueDate)}</td>
                    <td>{s.verified ? s.reminderCount : <span className="badge warn">number not verified</span>}</td>
                    <td><button className="btn small primary" onClick={() => markPaid(s._id)}>Mark paid</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Due in next 7 days ({d.upcoming.length})</h3>
        {d.upcoming.length === 0 ? (
          <p className="muted">Nothing upcoming.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Mobile</th><th>Rent</th><th>Due on</th></tr></thead>
              <tbody>
                {d.upcoming.map((s) => (
                  <tr key={s._id}><td>{s.name}</td><td>{s.mobile}</td><td>{inr(s.monthlyRent)}</td><td>{fmtDate(s.nextDueDate)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="muted small">Manage everyone in <Link to="/students">Students</Link>.</p>
    </>
  )
}
