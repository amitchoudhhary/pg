import { useEffect, useState } from 'react'
import api, { errMsg } from '../api'

const TYPES = {
  otp: 'OTP',
  'auto-reminder': 'Auto reminder',
  'manual-reminder': 'Manual reminder',
  paid: 'Payment received',
}

export default function Messages() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/messages').then((r) => setRows(r.data)).catch((e) => setError(errMsg(e)))
  }, [])

  if (error) return <div className="alert error">{error}</div>
  if (!rows) return <p className="muted">Loading...</p>

  return (
    <>
      <h2>Sent messages</h2>
      <div className="card">
        <p className="muted small">
          Every SMS the system sends to students (OTP, automatic reminders, manual reminders, payment receipts).
        </p>
        {rows.length === 0 ? (
          <p className="muted">No messages yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Time</th><th>Student</th><th>Type</th><th>Message</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m._id}>
                    <td>{new Date(m.createdAt).toLocaleString('en-IN')}</td>
                    <td>{m.studentName}<div className="muted small">{m.mobile}</div></td>
                    <td>{TYPES[m.type] || m.type}</td>
                    <td style={{ maxWidth: 380 }}>{m.body}</td>
                    <td>
                      {m.status === 'sent' ? (
                        <span className="badge ok">Sent</span>
                      ) : (
                        <span className="badge bad" title={m.error}>Failed</span>
                      )}
                      {m.error && <div className="muted small">{m.error}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
